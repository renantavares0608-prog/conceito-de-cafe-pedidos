import { cookies } from "next/headers";
import { OWNER_SESSION_COOKIE, verifyOwnerSession } from "@/lib/auth";

export async function requireOwner(): Promise<boolean> {
  const token = cookies().get(OWNER_SESSION_COOKIE)?.value;
  return verifyOwnerSession(token);
}

export function unauthorized() {
  return new Response(JSON.stringify({ error: "Área restrita: entre com a senha do dono." }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}
