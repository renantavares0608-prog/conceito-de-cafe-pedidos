// Mercado Pago — Checkout Pro via Orders API.
// POST /v1/orders cria a order e devolve checkout_url; GET /v1/orders/{id}
// consulta o status. A confirmação de pagamento é SEMPRE no servidor:
// a tela de retorno nunca marca um pedido como pago por conta própria.
// Pix só aparece no checkout de produção E com chave Pix cadastrada na conta
// da loja; no checkout de teste o Pix não é oferecido (regra do Mercado Pago).
import { prisma } from "./prisma";
import { mapMpStatus } from "./mp-status";
import type { MpOrderStatus } from "./mp-status";

export type { MpOrderStatus } from "./mp-status";
export { mapMpStatus };

export interface MpCreateOrderInput {
  orderNumber: number;
  totalCents: number;
  items: { name: string; quantity: number; unitPriceCents: number }[];
  returnBaseUrl: string | null;
}

export interface MpCreateOrderResult {
  mpOrderId: string;
  checkoutUrl: string;
}

const MP_API = "https://api.mercadopago.com";

async function mpFetch(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // O Mercado Pago devolve { message, error (código), status }: guardar
    // o código e o HTTP junto com a mensagem — sem eles, um 403 de conta
    // bloqueada (PA_UNAUTHORIZED_RESULT_FROM_POLICIES) é indistinguível
    // de um token errado (401) na tela do cliente. Nada do token é exposto.
    const message = body?.message ?? body?.error ?? `Mercado Pago recusou a chamada (${res.status}).`;
    const code = typeof body?.error === "string" && body.error !== message ? body.error : null;
    const detail = typeof message === "string" ? message : "Mercado Pago recusou a chamada.";
    throw new Error(code ? `${detail} (código: ${code}, HTTP ${res.status})` : `${detail} (HTTP ${res.status})`);
  }
  return body;
}

/** Token ativo conforme o modo guardado (banco tem prioridade; env é fallback). */
export async function getActiveMpToken(): Promise<{ token: string; mode: "TESTE" | "PRODUCAO" } | null> {
  const settings = await prisma.settings.findFirst();
  const mode = settings?.paymentMode ?? "TESTE";
  const dbToken = mode === "PRODUCAO" ? settings?.mpProdToken : settings?.mpTestToken;
  const token = dbToken ?? (mode === "PRODUCAO" ? process.env.MP_PROD_ACCESS_TOKEN : process.env.MP_TEST_ACCESS_TOKEN);
  if (!token) return null;
  return { token, mode };
}

export async function createMpOrder(token: string, input: MpCreateOrderInput): Promise<MpCreateOrderResult> {
  const payload: Record<string, unknown> = {
    type: "online",
    processing_mode: "manual",
    capture_mode: "automatic_async",
    total_amount: input.totalCents / 100,
    external_reference: `conceito-de-cafe-pedido-${input.orderNumber}`,
    items: input.items.map((i) => ({
      title: i.name,
      quantity: i.quantity,
      unit_price: i.unitPriceCents / 100,
      total_amount: (i.unitPriceCents * i.quantity) / 100,
    })),
  };
  if (input.returnBaseUrl) {
    const base = input.returnBaseUrl.replace(/\/$/, "");
    payload.config = {
      online: {
        success_url: `${base}/pedido/${input.orderNumber}?status=sucesso`,
        pending_url: `${base}/pedido/${input.orderNumber}?status=pendente`,
        failure_url: `${base}/pedido/${input.orderNumber}?status=falha`,
        auto_return: "all",
      },
    };
  }
  const body = await mpFetch(token, "/v1/orders", { method: "POST", body: JSON.stringify(payload) });
  if (!body?.id || !body?.checkout_url) {
    throw new Error("Mercado Pago não devolveu o link de pagamento.");
  }
  return { mpOrderId: String(body.id), checkoutUrl: String(body.checkout_url) };
}

export async function getMpOrder(token: string, mpOrderId: string): Promise<{ status: MpOrderStatus; paymentMethod?: string }> {
  const body = await mpFetch(token, `/v1/orders/${encodeURIComponent(mpOrderId)}`);
  const status = String(body?.status ?? "");
  const paymentMethod =
    body?.transactions?.[0]?.payment_method_id ?? body?.payments?.[0]?.payment_method_id ?? undefined;
  return { status, paymentMethod: paymentMethod ? String(paymentMethod) : undefined };
}

/** processed = pago; processing/waiting_payment = pendente; failed/canceled/expired = recusado. (ver src/lib/mp-status.ts) */
