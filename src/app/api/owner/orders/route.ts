import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner, unauthorized } from "@/lib/owner-guard";

export const dynamic = "force-dynamic";

// GET /api/owner/orders — lista de pedidos do dono (mais recentes primeiro).
export async function GET() {
  if (!(await requireOwner())) return unauthorized();
  const orders = await prisma.order.findMany({
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ orders });
}

// POST /api/owner/orders — marca pedido como impresso.
export async function POST(req: Request) {
  if (!(await requireOwner())) return unauthorized();
  const parsed = z.object({ orderId: z.string(), printed: z.boolean().default(true) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  const order = await prisma.order.update({
    where: { id: parsed.data.orderId },
    data: { printedAt: parsed.data.printed ? new Date() : null },
  });
  return NextResponse.json({ order });
}
