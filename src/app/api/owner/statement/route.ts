import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, unauthorized } from "@/lib/owner-guard";
import { manausDayKey } from "@/lib/orders";

export const dynamic = "force-dynamic";

// GET /api/owner/statement?group=day|month|year — Extrato por período.
export async function GET(req: Request) {
  if (!(await requireOwner())) return unauthorized();
  const group = new URL(req.url).searchParams.get("group") ?? "day";
  const orders = await prisma.order.findMany({
    select: { createdAt: true, paidAt: true, totalCents: true, status: true },
    orderBy: { createdAt: "desc" },
  });

  const keyFor = (d: Date) => {
    const k = manausDayKey(d);
    if (group === "year") return k.slice(0, 4);
    if (group === "month") return k.slice(0, 7);
    return k;
  };

  const map = new Map<string, { period: string; orders: number; totalCents: number; revenueCents: number; paidCount: number }>();
  for (const o of orders) {
    const key = keyFor(o.createdAt);
    const row = map.get(key) ?? { period: key, orders: 0, totalCents: 0, revenueCents: 0, paidCount: 0 };
    row.orders += 1;
    row.totalCents += o.totalCents;
    if (o.status === "PAGO" && o.paidAt && keyFor(o.paidAt) === key) {
      row.revenueCents += o.totalCents;
      row.paidCount += 1;
    }
    map.set(key, row);
  }
  return NextResponse.json({ group, rows: [...map.values()].sort((a, b) => (a.period < b.period ? 1 : -1)) });
}
