import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner, unauthorized } from "@/lib/owner-guard";

export const dynamic = "force-dynamic";

// GET /api/owner/status — diz se há sessão do dono e se já existe senha.
export async function GET() {
  const settings = await prisma.settings.findFirst();
  const authenticated = await requireOwner();
  return NextResponse.json({
    authenticated,
    hasPassword: Boolean(settings?.ownerPasswordHash),
  });
}
