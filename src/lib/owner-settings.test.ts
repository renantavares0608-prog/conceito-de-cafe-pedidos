import test from "node:test";
import assert from "node:assert/strict";
import { normalizePrintFeedToken, settingsPublicView } from "./owner-settings";

const TOKEN = "abc123-token-do-feed";

function baseSettings(over: Record<string, unknown> = {}) {
  return {
    id: "s1",
    paymentMode: "TESTE",
    mpTestToken: "TEST-xyz",
    mpProdToken: null,
    printFeedToken: TOKEN,
    returnBaseUrl: null,
    deliveryFeeCents: null,
    printerName: null,
    printerIp: null,
    printerPort: 9100,
    ownerPasswordHash: null,
    ownerPasswordSalt: null,
    updatedAt: new Date(),
    ...over,
  } as never;
}

// ---------------------------------------------------------------------------
// Normalização do printFeedToken no PUT
// ---------------------------------------------------------------------------

test("owner-settings: normalizePrintFeedToken apara espaços", () => {
  assert.equal(normalizePrintFeedToken(`  ${TOKEN}  `), TOKEN);
});

test("owner-settings: normalizePrintFeedToken com string vazia limpa o token", () => {
  assert.equal(normalizePrintFeedToken(""), null);
  assert.equal(normalizePrintFeedToken("   "), null);
});

test("owner-settings: normalizePrintFeedToken com null limpa o token", () => {
  assert.equal(normalizePrintFeedToken(null), null);
});

test("owner-settings: normalizePrintFeedToken com undefined não toca no token", () => {
  assert.equal(normalizePrintFeedToken(undefined), undefined);
});

// ---------------------------------------------------------------------------
// Visão pública (GET/PUT): o valor do token nunca volta para o cliente
// ---------------------------------------------------------------------------

test("owner-settings: settingsPublicView não expõe o token do feed", () => {
  const view = settingsPublicView(baseSettings());
  assert.ok(view);
  assert.equal(view!.printFeedTokenConnected, true);
  assert.equal(JSON.stringify(view).includes(TOKEN), false);
  assert.equal("printFeedToken" in view!, false);
});

test("owner-settings: settingsPublicView com token ausente diz não conectado", () => {
  const view = settingsPublicView(baseSettings({ printFeedToken: null }));
  assert.ok(view);
  assert.equal(view!.printFeedTokenConnected, false);
});

test("owner-settings: settingsPublicView também não expõe os tokens do Mercado Pago", () => {
  const view = settingsPublicView(baseSettings());
  assert.ok(view);
  assert.equal(JSON.stringify(view).includes("TEST-xyz"), false);
  assert.equal("mpTestToken" in view!, false);
  assert.equal("mpProdToken" in view!, false);
});

test("owner-settings: settingsPublicView com settings null devolve null", () => {
  assert.equal(settingsPublicView(null), null);
});
