import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Catálogo público: preço e disponibilidade atuais do banco.
export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: { items: { orderBy: { code: "asc" } } },
      orderBy: { slug: "asc" },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    // Em build sem banco (ex.: Vercel sem DATABASE_URL), não derrubar o build.
    console.error("GET /api/menu falhou:", err);
    return NextResponse.json(
      { error: "Cardápio indisponível no momento." },
      { status: 503 },
    );
  }
}
