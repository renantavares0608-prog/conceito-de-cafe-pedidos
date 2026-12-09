import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// POST /api/payments/[id]/test-confirm — só para o checkout simulado:
// marca pago apenas se a order for TEST-ORDER- (sem token conectado).
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const n = Number(params.id);
  const order = await prisma.order.findFirst({
    where: Number.isInteger(n) ? { number: n } : { id: params.id },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  if (!order.mpOrderId?.startsWith("TEST-ORDER-")) {
    return NextResponse.json({ error: "A confirmação de teste está desativada quando há token conectado." }, { status: 400 });
  }
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { status: "PAGO", paidAt: new Date(), paymentMethod: "Pix (teste)" },
  });
  return NextResponse.json({ order: updated });
}
