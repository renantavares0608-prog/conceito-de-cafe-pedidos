import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner, unauthorized } from "@/lib/owner-guard";
import { normalizePrintFeedToken, settingsPublicView } from "@/lib/owner-settings";

export const dynamic = "force-dynamic";

// GET /api/owner/settings — status (nunca devolve os tokens, só conectado/não).
export async function GET() {
  if (!(await requireOwner())) return unauthorized();
  const s = await prisma.settings.findFirst();
  return NextResponse.json({ settings: settingsPublicView(s) });
}

// PUT /api/owner/settings — pagamento, taxa de entrega e impressora.
// Ativar PRODUÇÃO exige token de produção conectado.
export async function PUT(req: Request) {
  if (!(await requireOwner())) return unauthorized();
  const parsed = z
    .object({
      paymentMode: z.enum(["TESTE", "PRODUCAO"]).optional(),
      mpTestToken: z.string().max(300).nullable().optional(),
      mpProdToken: z.string().max(300).nullable().optional(),
      printFeedToken: z.string().max(200).nullable().optional(),
      returnBaseUrl: z.string().max(300).nullable().optional(),
      deliveryFeeCents: z.number().int().min(0).max(10000).nullable().optional(),
      printerName: z.string().max(80).nullable().optional(),
      printerIp: z.string().max(45).nullable().optional(),
      printerPort: z.number().int().min(1).max(65535).optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });

  const settings = await prisma.settings.findFirst();
  if (!settings) return NextResponse.json({ error: "Loja não configurada." }, { status: 500 });

  const nextMode = parsed.data.paymentMode ?? settings.paymentMode;
  const nextProdToken = parsed.data.mpProdToken ?? settings.mpProdToken;
  if (nextMode === "PRODUCAO" && !nextProdToken) {
    return NextResponse.json({ error: "Para ativar o modo de produção, conecte primeiro o Access Token de produção." }, { status: 400 });
  }

  const { printFeedToken, ...rest } = parsed.data;
  const normalizedFeedToken = normalizePrintFeedToken(printFeedToken);
  const updated = await prisma.settings.update({
    where: { id: settings.id },
    data: {
      ...rest,
      ...(normalizedFeedToken === undefined ? {} : { printFeedToken: normalizedFeedToken }),
    },
  });
  return NextResponse.json({ settings: settingsPublicView(updated) });
}
