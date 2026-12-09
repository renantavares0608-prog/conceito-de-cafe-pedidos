import test from "node:test";
import assert from "node:assert/strict";
import { receiptTotals } from "./receipt";

// Regressão do 500 de /pedido/[id] (2026-12-09): receiptTotals vivia
// em src/components/receipt.tsx, um módulo "use client" — importar
// uma função comum de lá num Server Component retorna undefined e a
// página quebra com "receiptTotals is not a function". A função agora
// vive aqui, em "@/lib/receipt", e estes testes garantem o contrato.
test("receiptTotals: retirada não tem taxa de entrega", () => {
  const r = receiptTotals({
    fulfillment: "RETIRADA",
    items: [{ quantity: 1, unitPriceCents: 400 }],
    totalCents: 400,
  });
  assert.equal(r.subtotal, 400);
  assert.equal(r.deliveryFee, null);
});

test("receiptTotals: delivery deriva a taxa do total menos os itens", () => {
  const r = receiptTotals({
    fulfillment: "DELIVERY",
    items: [
      { quantity: 2, unitPriceCents: 500 },
      { quantity: 1, unitPriceCents: 700 },
    ],
    totalCents: 2200,
  });
  assert.equal(r.subtotal, 1700);
  assert.equal(r.deliveryFee, 500);
});
