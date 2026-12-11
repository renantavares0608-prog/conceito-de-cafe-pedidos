import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  isCoroadoNeighborhood,
  ONLY_COROADO_MESSAGE,
  orderTotalCents,
  validateCartLines,
} from "@/lib/orders";

export const dynamic = "force-dynamic";

const lineSchema = z.object({
  code: z.string(),
  quantity: z.number().int().min(1).max(20),
  observation: z.string().max(200).optional(),
});

const createSchema = z.object({
  customerName: z.string().min(2).max(80),
  phone: z.string().max(20).optional(),
  fulfillment: z.enum(["DELIVERY", "RETIRADA"]),
  address: z.string().max(200).optional(),
  neighborhood: z.string().max(80).optional(),
  notes: z.string().max(300).optional(),
  items: z.array(lineSchema).min(1).max(30),
});

// POST /api/orders — cria o pedido com total recalculado no servidor.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados do pedido inválidos." }, { status: 400 });
  }
  const data = parsed.data;
  if (data.fulfillment === "DELIVERY") {
    if (!data.address?.trim()) {
      return NextResponse.json({ error: "Informe o endereço para delivery." }, { status: 400 });
    }
    if (!data.neighborhood?.trim()) {
      return NextResponse.json({ error: "Informe o bairro para delivery." }, { status: 400 });
    }
    // Delivery só no Coroado: o bairro é validado no servidor mesmo que o
    // cliente seja contornado — o total continua com a taxa de R$ 5,00.
    if (!isCoroadoNeighborhood(data.neighborhood)) {
      return NextResponse.json({ error: ONLY_COROADO_MESSAGE }, { status: 400 });
    }
  }

  const codes = data.items.map((i) => i.code);
  const dbItems = await prisma.menuItem.findMany({ where: { code: { in: codes } } });
  const byCode = new Map(dbItems.map((i) => [i.code, i]));

  const lines = [];
  for (const item of data.items) {
    const db = byCode.get(item.code);
    if (!db) return NextResponse.json({ error: `Item ${item.code} não encontrado.` }, { status: 400 });
    if (!db.available) return NextResponse.json({ error: `${db.name} está indisponível no momento.` }, { status: 400 });
    if (db.priceCents === null) {
      return NextResponse.json({ error: `${db.name} está sem preço confirmado e não pode entrar no pedido.` }, { status: 400 });
    }
    lines.push({ code: db.code, name: db.name, unitPriceCents: db.priceCents, quantity: item.quantity, observation: item.observation });
  }
  const err = validateCartLines(lines);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const settings = await prisma.settings.findFirst();
  const deliveryFee = data.fulfillment === "DELIVERY" ? settings?.deliveryFeeCents ?? null : null;
  const totalCents = orderTotalCents(lines, deliveryFee);

  const order = await prisma.order.create({
    data: {
      customerName: data.customerName,
      phone: data.phone ?? null,
      fulfillment: data.fulfillment,
      address: data.address ?? null,
      neighborhood: data.neighborhood ?? null,
      notes: data.notes ?? null,
      totalCents,
      items: {
        create: lines.map((l) => ({
          menuItemId: byCode.get(l.code)!.id,
          name: l.name,
          quantity: l.quantity,
          unitPriceCents: l.unitPriceCents,
          observation: l.observation ?? null,
        })),
      },
    },
    include: { items: true },
  });

  return NextResponse.json({ order }, { status: 201 });
}
