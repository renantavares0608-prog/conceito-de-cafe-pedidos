// Regras de domínio do pedido — funções puras, cobertas por testes em
// src/lib/orders.test.ts. Totais sempre recalculados no servidor a partir
// dos preços do banco; o cliente nunca define o total.
import { formatBRL } from "./menu-data";

export interface CartLine {
  code: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  observation?: string;
}

export function orderTotalCents(lines: CartLine[], deliveryFeeCents: number | null): number {
  const items = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
  return items + (deliveryFeeCents ?? 0);
}

/** Mensagem padrão quando o delivery é para fora da área atendida. */
export const ONLY_COROADO_MESSAGE =
  "Entregamos somente no Coroado (R$ 3,00) e no Ouro Verde (R$ 4,00).";

/** Taxas de entrega por bairro, em centavos. */
export const DELIVERY_FEES_CENTS = { coroado: 300, "ouro verde": 400 } as const;

/** Normaliza um bairro digitado: minúsculas, sem acentos e sem espaços extras. */
export function normalizeNeighborhood(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Delivery só no Coroado: aceita "Coroado", "Coroado 2", "Coroado II",
 * "coroado2" etc. — o que vier depois de "coroado" só pode ser espaço,
 * número ou algarismo romano (rejeita "Coroado Alto", "Aleixo", "Japiim"...).
 */
export function isCoroadoNeighborhood(value: string | null | undefined): boolean {
  if (!value) return false;
  const n = normalizeNeighborhood(value);
  if (n === "coroado") return true;
  if (!n.startsWith("coroado")) return false;
  const rest = n.slice("coroado".length);
  return rest.length > 0 && /^[\s\d ivx]+$/.test(rest);
}

export function validateCartLines(lines: CartLine[]): string | null {
  if (lines.length === 0) return "O carrinho está vazio.";
  for (const l of lines) {
    if (!Number.isInteger(l.quantity) || l.quantity < 1) return `Quantidade inválida para ${l.name}.`;
    if (!Number.isInteger(l.unitPriceCents) || l.unitPriceCents <= 0) {
      return `${l.name} está sem preço confirmado e não pode entrar no pedido.`;
    }
  }
  return null;
}

export function whatsappOrderMessage(order: {
  number: number;
  customerName: string;
  fulfillment: string;
  address?: string | null;
  neighborhood?: string | null;
  items: { name: string; quantity: number; unitPriceCents: number; observation?: string | null }[];
  totalCents: number;
  paymentMethod?: string | null;
}): string {
  const lines = [
    `Olá! Quero fazer um pedido no Conceito de Café ☕`,
    ``,
    `Pedido nº ${order.number} — ${order.customerName}`,
    order.fulfillment === "DELIVERY"
      ? `Delivery — ${order.address ?? ""}${order.neighborhood ? ` — ${order.neighborhood}` : ""}`
      : `Retirada no local`,
    ``,
    ...order.items.map(
      (i) =>
        `${i.quantity}x ${i.name} — ${formatBRL(i.unitPriceCents * i.quantity)}${i.observation ? ` (${i.observation})` : ""}`,
    ),
    ``,
    `Total: ${formatBRL(order.totalCents)}`,
    order.paymentMethod ? `Pagamento: ${order.paymentMethod}` : ``,
    `Pedido pago no Mercado Pago.`,
  ];
  return lines.filter((l) => l !== "").join("\n");
}

export function buildWhatsAppLink(phoneE164: string, message: string): string {
  return `https://wa.me/${phoneE164}?text=${encodeURIComponent(message)}`;
}

/** Chave do dia no fuso de Manaus (America/Manaus, UTC-4). */
export function manausDayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Manaus",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export interface SalesRow {
  paidAt: Date | null;
  createdAt: Date;
  totalCents: number;
  status: string;
}

export function summarizeDay(rows: SalesRow[], dayKey: string): { orders: number; totalCents: number; revenueCents: number; paidCount: number } {
  const today = rows.filter((r) => manausDayKey(r.createdAt) === dayKey);
  const paidToday = rows.filter((r) => r.status === "PAGO" && r.paidAt && manausDayKey(r.paidAt) === dayKey);
  return {
    orders: today.length,
    totalCents: today.reduce((s, r) => s + r.totalCents, 0),
    revenueCents: paidToday.reduce((s, r) => s + r.totalCents, 0),
    paidCount: paidToday.length,
  };
}

/** Taxa de entrega do bairro, ou null se fora da área atendida. */
export function deliveryFeeCentsForNeighborhood(
  value: string | null | undefined,
): number | null {
  if (!value) return null;
  if (isCoroadoNeighborhood(value)) return DELIVERY_FEES_CENTS.coroado;
  if (normalizeNeighborhood(value) === "ouro verde")
    return DELIVERY_FEES_CENTS["ouro verde"];
  return null;
}

export function isDeliveryNeighborhood(value: string | null | undefined): boolean {
  return deliveryFeeCentsForNeighborhood(value) !== null;
}
