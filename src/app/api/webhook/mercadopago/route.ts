import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveMpToken, getMpOrder, mapMpStatus } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

// Webhook do Mercado Pago (Orders). Recebe a notificação, consulta a order
// na API e só então marca o pedido como pago. Nunca confia só no corpo
// da notificação nem na tela de retorno.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const topic = String(body?.topic ?? body?.type ?? "");
  const mpOrderId =
    body?.data?.id ?? body?.resource ?? body?.order?.id ?? body?.id ?? null;

  if (!mpOrderId || !/order/i.test(topic + JSON.stringify(body).slice(0, 200))) {
    // Notificação sem order identificável: responde 200 sem tocar em nada.
    return NextResponse.json({ ok: true, ignored: true });
  }

  const order = await prisma.order.findFirst({ where: { mpOrderId: String(mpOrderId) } });
  if (!order) return NextResponse.json({ ok: true, ignored: true });

  const active = await getActiveMpToken();
  if (!active) return NextResponse.json({ ok: false, error: "Sem token conectado." });

  try {
    const mp = await getMpOrder(active.token, String(mpOrderId));
    const mapped = mapMpStatus(mp.status);
    const data: Record<string, unknown> = { status: mapped };
    if (mapped === "PAGO" && order.status !== "PAGO") {
      data.paidAt = new Date();
      data.paymentMethod = mp.paymentMethod ?? null;
    }
    await prisma.order.update({ where: { id: order.id }, data });
    return NextResponse.json({ ok: true, status: mapped });
  } catch {
    return NextResponse.json({ ok: false, error: "Falha ao consultar a order." }, { status: 502 });
  }
}
