import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/orders/[id] — pedido por id (número ou id).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const n = Number(params.id);
  const order = await prisma.order.findFirst({
    where: Number.isInteger(n) ? { number: n } : { id: params.id },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  return NextResponse.json({ order });
}
