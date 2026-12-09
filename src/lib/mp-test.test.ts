import test from "node:test";
import assert from "node:assert/strict";
import { mapMpTestStatus, mpTestResult, mpTestNoToken, mpTestNetworkError } from "./mp-test";

// ---------------------------------------------------------------------------
// Mapeamento do HTTP do GET /users/me para o motivo do teste
// ---------------------------------------------------------------------------

test("mp-test: 200 é conexão OK", () => {
  assert.equal(mapMpTestStatus(200), "ok");
  assert.deepEqual(mpTestResult(200), { ok: true, httpStatus: 200, reason: "ok" });
});

test("mp-test: 401 é token inválido", () => {
  assert.equal(mapMpTestStatus(401), "token_invalido");
  assert.deepEqual(mpTestResult(401), { ok: false, httpStatus: 401, reason: "token_invalido" });
});

test("mp-test: 403 é conta bloqueada", () => {
  assert.equal(mapMpTestStatus(403), "conta_bloqueada");
  assert.deepEqual(mpTestResult(403), { ok: false, httpStatus: 403, reason: "conta_bloqueada" });
});

test("mp-test: outros HTTP (400, 404, 429, 500) são 'outro'", () => {
  for (const status of [400, 404, 429, 500, 502]) {
    assert.equal(mapMpTestStatus(status), "outro");
    assert.deepEqual(mpTestResult(status), { ok: false, httpStatus: status, reason: "outro" });
  }
});

test("mp-test: sem token não há HTTP", () => {
  assert.deepEqual(mpTestNoToken(), { ok: false, httpStatus: null, reason: "sem_token" });
});

test("mp-test: erro de rede não há HTTP", () => {
  assert.deepEqual(mpTestNetworkError(), { ok: false, httpStatus: null, reason: "erro_rede" });
});
