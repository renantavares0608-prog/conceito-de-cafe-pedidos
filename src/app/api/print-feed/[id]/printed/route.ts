import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkFeedAuth, markOrderPrinted } from "@/lib/print-feed";

export const dynamic = "force-dynamic";

// POST /api/print-feed/{id}/printed — a ponte de impressão marca o
// pedido como impresso depois de imprimir o cupom (Bearer token).
// Corpo: { printed: true, printedAt?: "<ISO>" }. Com printed=false,
// limpa a marcação (printedAt volta a null).
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const auth = await checkFeedAuth(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const parsed = z
    .object({
      printed: z.boolean(),
      printedAt: z.string().datetime({ offset: true }).optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }
  try {
    const updated = await markOrderPrinted(prisma, params.id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }
    return NextResponse.json({
      id: updated.id,
      number: updated.number,
      printedAt: updated.printedAt,
    });
  } catch (err) {
    console.error("POST /api/print-feed/[id]/printed falhou:", err);
    return NextResponse.json(
      { error: "Não foi possível marcar o pedido como impresso." },
      { status: 503 },
    );
  }
}
