import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, unauthorized } from "@/lib/owner-guard";
import { manausDayKey, summarizeDay } from "@/lib/orders";

export const dynamic = "force-dynamic";

// GET /api/owner/summary — Resumo do dia (zera sozinho a cada dia, Manaus).
export async function GET() {
  if (!(await requireOwner())) return unauthorized();
  const orders = await prisma.order.findMany({
    select: { paidAt: true, createdAt: true, totalCents: true, status: true },
  });
  const todayKey = manausDayKey(new Date());
  const day = summarizeDay(orders, todayKey);
  const all = {
    orders: orders.length,
    totalCents: orders.reduce((s, o) => s + o.totalCents, 0),
    revenueCents: orders.filter((o) => o.status === "PAGO").reduce((s, o) => s + o.totalCents, 0),
  };
  return NextResponse.json({ day: { ...day, date: todayKey }, all });
}
