// Autenticação da Área do dono: senha guardada só como hash scrypt no
// servidor, sessão de 12h com token aleatório guardado só como hash.
// Não existe senha fixa nem conta de administrador pré-criada: a senha é
// criada pelo dono no primeiro acesso à Área do dono.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { prisma } from "./prisma";

export const OWNER_SESSION_COOKIE = "owner_session";
export const OWNER_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function hashPassword(password: string, salt?: string) {
  const s = salt ?? randomBytes(16).toString("hex");
  const hash = scryptSync(password, s, 64).toString("hex");
  return { hash, salt: s };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/** Cria uma sessão de dono e devolve o token em claro (só neste momento). */
export async function createOwnerSession(): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await prisma.ownerSession.create({
    data: {
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + OWNER_SESSION_TTL_MS),
    },
  });
  return token;
}

export async function verifyOwnerSession(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const session = await prisma.ownerSession.findUnique({
    where: { tokenHash: sha256(token) },
  });
  if (!session) return false;
  if (session.expiresAt < new Date()) {
    await prisma.ownerSession.delete({ where: { id: session.id } }).catch(() => undefined);
    return false;
  }
  return true;
}

export async function revokeOwnerSession(token: string | undefined | null): Promise<void> {
  if (!token) return;
  await prisma.ownerSession.deleteMany({ where: { tokenHash: sha256(token) } });
}

export function ownerSessionCookie(token: string): string {
  return `${OWNER_SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${OWNER_SESSION_TTL_MS / 1000}; ${
    process.env.NODE_ENV === "production" ? "Secure; " : ""
  }`;
}

export function clearOwnerSessionCookie(): string {
  return `${OWNER_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
