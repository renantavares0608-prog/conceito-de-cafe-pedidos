import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createMpOrder, getActiveMpToken } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";

// POST /api/payments — cria o pagamento (order) no Mercado Pago.
// Sem token conectado: devolve modo "simulado" (checkout interno de teste,
// claramente rotulado — nunca finge ser o Mercado Pago).
export async function POST(req: Request) {
  const parsed = z.object({ orderId: z.string() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  if (order.status === "PAGO") return NextResponse.json({ error: "Este pedido já está pago." }, { status: 400 });

  const active = await getActiveMpToken();
  if (!active) {
    const mpOrderId = `TEST-ORDER-${order.number}-${Date.now()}`;
    await prisma.order.update({ where: { id: order.id }, data: { mpOrderId } });
    return NextResponse.json({ mode: "simulado", mpOrderId, checkoutUrl: `/checkout-teste?pedido=${order.number}` });
  }

  const settings = await prisma.settings.findFirst();
  try {
    const result = await createMpOrder(active.token, {
      orderNumber: order.number,
      totalCents: order.totalCents,
      items: order.items.map((i) => ({ name: i.name, quantity: i.quantity, unitPriceCents: i.unitPriceCents })),
      returnBaseUrl: settings?.returnBaseUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? null,
    });
    await prisma.order.update({ where: { id: order.id }, data: { mpOrderId: result.mpOrderId } });
    return NextResponse.json({ mode: "mercadopago", mpOrderId: result.mpOrderId, checkoutUrl: result.checkoutUrl });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "O Mercado Pago recusou a criação do pagamento." }, { status: 502 });
  }
}
