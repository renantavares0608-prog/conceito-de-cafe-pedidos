import { NextResponse } from "next/server";
import { requireOwner, unauthorized } from "@/lib/owner-guard";
import { getActiveMpToken } from "@/lib/mercadopago";
import { mpTestResult, mpTestNoToken, mpTestNetworkError } from "@/lib/mp-test";

export const dynamic = "force-dynamic";

// GET /api/owner/mp-test — testa se o token ativo do Mercado Pago é aceito.
// Faz GET /users/me só para validar a credencial e devolve APENAS
// { ok, httpStatus, reason } — nunca o token, nem parte dele, nem o corpo
// da resposta do Mercado Pago (que pode conter dados da conta).
export async function GET() {
  if (!(await requireOwner())) return unauthorized();

  const active = await getActiveMpToken();
  if (!active) return NextResponse.json(mpTestNoToken());

  try {
    const res = await fetch("https://api.mercadopago.com/users/me", {
      headers: { Authorization: `Bearer ${active.token}` },
      // Sem corpo e sem log: só o HTTP interessa.
      signal: AbortSignal.timeout(8000),
    });
    // Consome o corpo sem usá-lo, para não deixar a conexão pendurada.
    await res.arrayBuffer().catch(() => undefined);
    return NextResponse.json(mpTestResult(res.status));
  } catch {
    return NextResponse.json(mpTestNetworkError());
  }
}
