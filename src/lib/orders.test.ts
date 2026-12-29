import test from "node:test";
import assert from "node:assert/strict";
import { MENU_ITEMS } from "./menu-data";
import { mapMpStatus } from "./mp-status";
import { manausDayKey, isCoroadoNeighborhood, deliveryFeeCentsForNeighborhood, orderTotalCents, summarizeDay, validateCartLines, whatsappOrderMessage } from "./orders";
import { buildReceiptText } from "./receipt";

test("cardápio tem 112 itens, sem códigos duplicados", () => {
  assert.equal(MENU_ITEMS.length, 112);
  assert.equal(new Set(MENU_ITEMS.map((i) => i.code)).size, 112);
});

test("preços corrigidos pela foto do cardápio oficial", () => {
  const t20 = MENU_ITEMS.find((i) => i.code === "TAP-20")!;
  const t27 = MENU_ITEMS.find((i) => i.code === "TAP-27")!;
  assert.equal(t20.name.toLowerCase().includes("tucumã e queijo"), true);
  assert.equal(t20.priceCents, 1000);
  assert.equal(t27.priceCents, 2000);
  assert.equal(MENU_ITEMS.find((i) => i.code === "XCAB")!.priceCents, 1500);
});

test("todos os 112 itens têm preço verificado (foto do cardápio 2026-12-09)", () => {
  const todos = MENU_ITEMS.filter((i) => i.priceCents === null);
  assert.equal(todos.length, 0);
  assert.ok(MENU_ITEMS.every((i) => i.needsConfirmation !== true));
  // Pães que estavam sem preço: nº 60 (mais pedido) e nº 54 (segundo "50" da foto).
  assert.equal(MENU_ITEMS.find((i) => i.code === "PAO-60")!.priceCents, 1600);
  assert.equal(MENU_ITEMS.find((i) => i.code === "PAO-54")!.priceCents, 800);
  assert.equal(MENU_ITEMS.find((i) => i.code === "PAO-41")!.priceCents, 600);
});

test("total do pedido soma itens + taxa de entrega", () => {
  const lines = [
    { code: "XCAB", name: "X-Caboquinho", unitPriceCents: 1500, quantity: 1 },
    { code: "TAP-09", name: "Tapioca nº 09", unitPriceCents: 1100, quantity: 2 },
  ];
  assert.equal(orderTotalCents(lines, null), 3700);
  assert.equal(orderTotalCents(lines, 700), 4400);
});

test("carrinho recusa item sem preço confirmado", () => {
  const err = validateCartLines([{ code: "PAO-41", name: "Pão nº 41", unitPriceCents: 0, quantity: 1 }]);
  assert.ok(err);
  assert.equal(validateCartLines([{ code: "XCAB", name: "X", unitPriceCents: 1500, quantity: 1 }]), null);
});

test("status do Mercado Pago mapeia para pago/pendente/recusado", () => {
  assert.equal(mapMpStatus("processed"), "PAGO");
  assert.equal(mapMpStatus("processing"), "PENDENTE");
  assert.equal(mapMpStatus("waiting_payment"), "PENDENTE");
  assert.equal(mapMpStatus("failed"), "RECUSADO");
  assert.equal(mapMpStatus("canceled"), "RECUSADO");
});

test("mensagem de WhatsApp traz pedido completo e total", () => {
  const msg = whatsappOrderMessage({
    number: 1,
    customerName: "Maria",
    fulfillment: "DELIVERY",
    address: "Rua Paulo Lopes, 12",
    neighborhood: "Coroado 2",
    items: [{ name: "X-Caboquinho", quantity: 1, unitPriceCents: 1500 }],
    totalCents: 1500,
    paymentMethod: "Pix",
  });
  assert.ok(msg.includes("Pedido nº 1"));
  assert.ok(msg.includes("R$ 15,00"));
  assert.ok(msg.includes("Pix"));
});

test("resumo do dia usa o fuso de Manaus e zera fora do dia", () => {
  const rows = [
    { paidAt: new Date("2026-12-08T10:00:00-04:00"), createdAt: new Date("2026-12-08T10:00:00-04:00"), totalCents: 1500, status: "PAGO" },
    { paidAt: null, createdAt: new Date("2026-12-07T10:00:00-04:00"), totalCents: 2000, status: "AGUARDANDO_PAGAMENTO" },
  ];
  assert.equal(manausDayKey(new Date("2026-12-08T12:00:00-04:00")), "2026-12-08");
  const s = summarizeDay(rows, "2026-12-08");
  assert.equal(s.orders, 1);
  assert.equal(s.revenueCents, 1500);
});

test("cupom de 80mm traz pedido, cliente e total", () => {
  const txt = buildReceiptText({
    number: 3,
    createdAt: new Date("2026-12-08T10:00:00-04:00"),
    customerName: "Maria",
    fulfillment: "RETIRADA",
    items: [{ name: "X-Caboquinho", quantity: 2, unitPriceCents: 1500 }],
    totalCents: 3000,
    paymentMethod: "Pix",
    status: "PAGO",
  });
  assert.ok(txt.includes("PEDIDO #3"));
  assert.ok(txt.includes("R$ 30,00"));
  assert.ok(txt.includes("PAGO"));
});

test("delivery só no Coroado: aceita Coroado e variações", () => {
  for (const b of ["Coroado", "coroado", "COROADO", "Coroado 2", "coroado2", "Coroado II", "  Coroado  ", "Coroado 1"]) {
    assert.equal(isCoroadoNeighborhood(b), true, b);
  }
});

test("delivery só no Coroado: rejeita outros bairros", () => {
  for (const b of ["Aleixo", "Japiim", "Centro", "Cidade Nova", "Coroado Alto", "", "  "]) {
    assert.equal(isCoroadoNeighborhood(b), false, JSON.stringify(b));
  }
  assert.equal(isCoroadoNeighborhood(null), false);
  assert.equal(isCoroadoNeighborhood(undefined), false);
});

test("taxa por bairro: Coroado 300, Ouro Verde 400, outros null", () => {
  assert.equal(deliveryFeeCentsForNeighborhood("Coroado 2"), 300);
  assert.equal(deliveryFeeCentsForNeighborhood("Ouro Verde"), 400);
  assert.equal(deliveryFeeCentsForNeighborhood("ouro  verde"), 400);
  assert.equal(deliveryFeeCentsForNeighborhood("Aleixo"), null);
  assert.equal(deliveryFeeCentsForNeighborhood(""), null);
});
