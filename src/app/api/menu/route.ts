import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Catálogo público: preço e disponibilidade atuais do banco.
export async function GET() {
  const categories = await prisma.category.findMany({
    include: { items: { orderBy: { code: "asc" } } },
    orderBy: { slug: "asc" },
  });
  return NextResponse.json({ categories });
}
