// Teste de conexão com o Mercado Pago (área do dono).
// GET /api/owner/mp-test usa o token ativo e chama GET /users/me só para
// saber se o token é aceito — a resposta NUNCA inclui o token nem o corpo
// da resposta do Mercado Pago (que pode conter dados da conta): só um
// código simples e o HTTP. Assim o dono diagnostica o erro
// PA_UNAUTHORIZED_RESULT_FROM_POLICIES sem expor credencial nenhuma.

export type MpTestReason =
  | "ok"
  | "sem_token"
  | "token_invalido"
  | "conta_bloqueada"
  | "erro_rede"
  | "outro";

export interface MpTestResult {
  ok: boolean;
  /** HTTP devolvido pelo Mercado Pago; null quando nem houve chamada. */
  httpStatus: number | null;
  reason: MpTestReason;
}

/** Mapeia o HTTP do GET /users/me para o motivo do teste. */
export function mapMpTestStatus(httpStatus: number): MpTestReason {
  if (httpStatus === 200) return "ok";
  if (httpStatus === 401) return "token_invalido";
  if (httpStatus === 403) return "conta_bloqueada";
  return "outro";
}

export function mpTestResult(httpStatus: number): MpTestResult {
  const reason = mapMpTestStatus(httpStatus);
  return { ok: reason === "ok", httpStatus, reason };
}

/** Resultado quando nem houve token para testar. */
export function mpTestNoToken(): MpTestResult {
  return { ok: false, httpStatus: null, reason: "sem_token" };
}

/** Resultado quando não foi possível falar com o Mercado Pago. */
export function mpTestNetworkError(): MpTestResult {
  return { ok: false, httpStatus: null, reason: "erro_rede" };
}
