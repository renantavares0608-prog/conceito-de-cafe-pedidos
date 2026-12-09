import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  clearOwnerSessionCookie,
  createOwnerSession,
  hashPassword,
  ownerSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ password: z.string().min(4).max(100) });

// POST /api/owner/login — cria a senha no primeiro acesso; depois valida.
// A senha nunca é guardada em texto puro (hash scrypt + salt no servidor).
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Senha inválida." }, { status: 400 });

  const settings = await prisma.settings.findFirst();
  if (!settings) return NextResponse.json({ error: "Loja não configurada." }, { status: 500 });

  if (!settings.ownerPasswordHash || !settings.ownerPasswordSalt) {
    const { hash, salt } = hashPassword(parsed.data.password);
    await prisma.settings.update({
      where: { id: settings.id },
      data: { ownerPasswordHash: hash, ownerPasswordSalt: salt },
    });
    const token = await createOwnerSession();
    const res = NextResponse.json({ ok: true, firstAccess: true });
    res.headers.set("Set-Cookie", ownerSessionCookie(token));
    return res;
  }

  if (!verifyPassword(parsed.data.password, settings.ownerPasswordHash, settings.ownerPasswordSalt)) {
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }
  const token = await createOwnerSession();
  const res = NextResponse.json({ ok: true });
  res.headers.set("Set-Cookie", ownerSessionCookie(token));
  return res;
}

// POST /api/owner/logout
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.headers.set("Set-Cookie", clearOwnerSessionCookie());
  return res;
}
