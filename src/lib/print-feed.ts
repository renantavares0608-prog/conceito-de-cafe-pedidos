// Feed de impressão para a ponte local do PC da loja
// (~/workspace/conceito-de-cafe-print-bridge/bridge.js).
//
// A ponte faz polling a cada 5 s: GET /api/print-feed?status=paid&printed=false
// com `Authorization: Bearer <PRINT_FEED_TOKEN>`, imprime cada pedido
// devolvido e depois marca como impresso com
// POST /api/print-feed/{id}/printed { printed: true, printedAt }.
//
// Segurança: o token do feed vive no BANCO (settings.printFeedToken,
// criado pelo dono na área do dono) com fallback para a variável de
// ambiente PRINT_FEED_TOKEN — o banco tem prioridade, igual ao
// getActiveMpToken do Mercado Pago. Sem token em nenhum dos dois, o
// feed responde 503 e nunca libera pedidos. O token nunca aparece em
// resposta, log ou erro. A comparação usa o hash SHA-256 dos dois
// lados com timingSafeEqual, para não vazar o tamanho do token.
//
// Pedidos simulados (checkout de teste, mpOrderId "TEST-ORDER-...") nunca
// entram no feed: só pedidos reais com status PAGO.
import { createHash, timingSafeEqual } from "crypto";
import type { Order, OrderItem, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";

export const SIMULATED_MP_ORDER_PREFIX = "TEST-ORDER-";

/** Pedido no formato que a ponte de impressão espera. */
export interface FeedOrderItem {
  name: string;
  quantity: number;
  priceCents: number;
  observation: string | null;
}

export interface FeedOrder {
  id: string;
  number: number;
  createdAt: string;
  customerName: string;
  type: "delivery" | "pickup";
  address: string | null;
  /** Grafia que a ponte lê (bridge.js usa `neighbourhood`). */
  neighbourhood: string | null;
  /** Mesma informação, grafia do schema Prisma. */
  neighborhood: string | null;
  items: FeedOrderItem[];
  totalCents: number;
  paymentMethod: string | null;
  paymentStatus: "paid";
  isTest: false;
}

export function isSimulatedOrder(mpOrderId: string | null | undefined): boolean {
  return !!mpOrderId?.startsWith(SIMULATED_MP_ORDER_PREFIX);
}

export function mapFeedOrder(order: Order & { items: OrderItem[] }): FeedOrder {
  return {
    id: order.id,
    number: order.number,
    createdAt: order.createdAt.toISOString(),
    customerName: order.customerName,
    type: order.fulfillment === "DELIVERY" ? "delivery" : "pickup",
    address: order.address,
    neighbourhood: order.neighborhood,
    neighborhood: order.neighborhood,
    items: order.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      priceCents: i.unitPriceCents,
      observation: i.observation,
    })),
    totalCents: order.totalCents,
    paymentMethod: order.paymentMethod,
    paymentStatus: "paid",
    isTest: false,
  };
}

export type FeedAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 503; error: string };

/** Token efetivo do feed: banco (settings.printFeedToken) tem prioridade
 *  sobre a variável de ambiente PRINT_FEED_TOKEN. null = feed desativado. */
export async function resolveFeedToken(
  db: Pick<PrismaClient, "settings"> = prisma,
  env: NodeJS.ProcessEnv = process.env,
): Promise<string | null> {
  const settings = await db.settings.findFirst();
  const dbToken = settings?.printFeedToken?.trim();
  if (dbToken) return dbToken;
  const envToken = env.PRINT_FEED_TOKEN?.trim();
  return envToken || null;
}

/**
 * Valida o Bearer token do feed. Sem token no banco nem em
 * PRINT_FEED_TOKEN, o feed não existe (503) — nunca libera pedidos
 * sem token. `db` e `env` são injetáveis para testes; por padrão usam
 * o Prisma e process.env.
 */
export async function checkFeedAuth(
  req: Request,
  db: Pick<PrismaClient, "settings"> = prisma,
  env: NodeJS.ProcessEnv = process.env,
): Promise<FeedAuthResult> {
  const configured = await resolveFeedToken(db, env);
  if (!configured) {
    return { ok: false, status: 503, error: "Feed de impressão não configurado." };
  }
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  // Compara hashes de tamanho fixo: timingSafeEqual exige buffers do
  // mesmo tamanho e a comparação não vaza o tamanho do token.
  const provided = createHash("sha256").update(token).digest();
  const expected = createHash("sha256").update(configured).digest();
  if (!token || !timingSafeEqual(provided, expected)) {
    return { ok: false, status: 401, error: "Não autorizado." };
  }
  return { ok: true };
}

/**
 * Lista pedidos pagos para o feed, mais antigos primeiro.
 * `printed=false` (padrão): só os ainda não impressos. `printed=true`:
 * só os já impressos. Pedidos simulados são excluídos.
 */
export async function listFeedOrders(
  db: PrismaClient,
  printed: boolean,
): Promise<FeedOrder[]> {
  const orders = await db.order.findMany({
    where: {
      status: "PAGO",
      printedAt: printed ? { not: null } : null,
      OR: [
        { mpOrderId: null },
        { mpOrderId: { not: { startsWith: SIMULATED_MP_ORDER_PREFIX } } },
      ],
    },
    include: { items: true },
    orderBy: { createdAt: "asc" },
  });
  // Cinto e suspensórios: mesmo que o filtro acima falhe, um pedido
  // simulado nunca sai daqui.
  return orders.filter((o) => !isSimulatedOrder(o.mpOrderId)).map(mapFeedOrder);
}

export interface MarkPrintedInput {
  printed: boolean;
  printedAt?: string;
}

/**
 * Marca (ou desmarca) um pedido como impresso. `idOrNumber` aceita o id
 * interno (cuid, o que a ponte envia — ela usa order.id) ou o número do
 * pedido. Retorna null quando o pedido não existe.
 */
export async function markOrderPrinted(
  db: PrismaClient,
  idOrNumber: string,
  input: MarkPrintedInput,
): Promise<Order | null> {
  const isNumber = /^\d+$/.test(idOrNumber);
  const order = await db.order.findUnique({
    where: isNumber ? { number: parseInt(idOrNumber, 10) } : { id: idOrNumber },
    include: { items: true },
  });
  if (!order) return null;
  const printedAt = input.printed
    ? input.printedAt
      ? new Date(input.printedAt)
      : new Date()
    : null;
  return db.order.update({ where: { id: order.id }, data: { printedAt } });
}
