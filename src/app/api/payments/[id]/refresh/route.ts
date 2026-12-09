import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveMpToken, getMpOrder, mapMpStatus } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

// POST /api/payments/[id]/refresh — reconsulta a Orders API e atualiza o
// status do pedido. Só o servidor marca como pago, e só após a consulta.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const n = Number(params.id);
  const order = await prisma.order.findFirst({
    where: Number.isInteger(n) ? { number: n } : { id: params.id },
  });
  if (!order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  if (!order.mpOrderId) return NextResponse.json({ order }, { status: 200 });
  if (order.mpOrderId.startsWith("TEST-ORDER-")) {
    return NextResponse.json({ order, note: "Checkout simulado: use o checkout de teste." });
  }

  const active = await getActiveMpToken();
  if (!active) return NextResponse.json({ error: "Nenhum token do Mercado Pago conectado." }, { status: 400 });

  try {
    const mp = await getMpOrder(active.token, order.mpOrderId);
    const mapped = mapMpStatus(mp.status);
    const data: Record<string, unknown> = { status: mapped };
    if (mapped === "PAGO" && order.status !== "PAGO") {
      data.paidAt = new Date();
      data.paymentMethod = mp.paymentMethod ?? null;
    }
    const updated = await prisma.order.update({ where: { id: order.id }, data });
    return NextResponse.json({ order: updated, mpStatus: mp.status });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Falha ao consultar o Mercado Pago." }, { status: 502 });
  }
}
