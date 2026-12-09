import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner, unauthorized } from "@/lib/owner-guard";

export const dynamic = "force-dynamic";

// PUT /api/owner/menu — edita nome, descrição, preço e disponibilidade de um item.
export async function PUT(req: Request) {
  if (!(await requireOwner())) return unauthorized();
  const parsed = z
    .object({
      code: z.string(),
      name: z.string().min(2).max(120).optional(),
      description: z.string().max(300).nullable().optional(),
      priceCents: z.number().int().min(0).max(100000).nullable().optional(),
      available: z.boolean().optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });

  const { code, ...data } = parsed.data;
  const item = await prisma.menuItem.update({
    where: { code },
    data: { ...data, needsConfirmation: data.priceCents === null ? true : false },
  });
  return NextResponse.json({ item });
}
