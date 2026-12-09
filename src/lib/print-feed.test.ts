import test from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";
import {
  checkFeedAuth,
  isSimulatedOrder,
  listFeedOrders,
  mapFeedOrder,
  markOrderPrinted,
} from "./print-feed";

// ---------------------------------------------------------------------------
// Banco falso: avalia o objeto `where` que listFeedOrders/markOrderPrinted
// constroem (status, printedAt null/{not:null}, OR, mpOrderId
// null/{not:{startsWith}}), para os testes validarem o filtro de verdade.
// ---------------------------------------------------------------------------

type FakeOrder = {
  id: string;
  number: number;
  customerName: string;
  fulfillment: "DELIVERY" | "RETIRADA";
  address: string | null;
  neighborhood: string | null;
  totalCents: number;
  status: string;
  paymentMethod: string | null;
  mpOrderId: string | null;
  paidAt: Date | null;
  printedAt: Date | null;
  createdAt: Date;
  items: { name: string; quantity: number; unitPriceCents: number; observation: string | null }[];
};

function matchField(value: unknown, cond: unknown): boolean {
  if (cond === null) return value === null;
  if (typeof cond === "object" && cond !== null) {
    const c = cond as Record<string, unknown>;
    if ("not" in c) {
      const not = c.not;
      if (not === null) return value !== null;
      if (typeof not === "object" && not !== null && "startsWith" in not) {
        return typeof value !== "string" || !value.startsWith(not.startsWith as string);
      }
      return !matchField(value, not);
    }
    if ("startsWith" in c) {
      return typeof value === "string" && value.startsWith(c.startsWith as string);
    }
    if ("equals" in c) return value === c.equals;
  }
  return value === cond;
}

function matchWhere(order: FakeOrder, where: Record<string, unknown>): boolean {
  for (const [key, cond] of Object.entries(where)) {
    if (key === "OR") {
      const branches = cond as Record<string, unknown>[];
      if (!branches.some((b) => matchWhere(order, b))) return false;
      continue;
    }
    if (!matchField((order as unknown as Record<string, unknown>)[key], cond)) return false;
  }
  return true;
}

function makeFakeDb(seed: FakeOrder[]) {
  const orders = seed.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }));
  const db = {
    order: {
      findMany: async ({ where, orderBy }: { where: Record<string, unknown>; orderBy?: { createdAt: string } }) => {
        const rows = orders.filter((o) => matchWhere(o, where));
        if (orderBy?.createdAt === "asc") rows.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        return rows;
      },
      findUnique: async ({ where }: { where: { id?: string; number?: number } }) => {
        return orders.find((o) => (where.id !== undefined ? o.id === where.id : o.number === where.number)) ?? null;
      },
      update: async ({ where, data }: { where: { id: string }; data: { printedAt: Date | null } }) => {
        const row = orders.find((o) => o.id === where.id);
        if (!row) throw new Error("not found");
        row.printedAt = data.printedAt;
        return row;
      },
    },
  };
  return { db: db as unknown as PrismaClient, orders };
}

function baseOrder(over: Partial<FakeOrder> & { id: string; number: number }): FakeOrder {
  return {
    customerName: "Cliente",
    fulfillment: "RETIRADA",
    address: null,
    neighborhood: null,
    totalCents: 400,
    status: "PAGO",
    paymentMethod: "Pix",
    mpOrderId: "mp-123",
    paidAt: new Date("2026-12-09T15:00:00Z"),
    printedAt: null,
    createdAt: new Date("2026-12-09T14:00:00Z"),
    items: [{ name: "Pão nº 40 — Manteiga", quantity: 1, unitPriceCents: 400, observation: null }],
    ...over,
  };
}

const TOKEN = "token-de-teste-do-feed";
const ENV_WITH_TOKEN: NodeJS.ProcessEnv = { ...process.env, PRINT_FEED_TOKEN: TOKEN };
const ENV_WITHOUT_TOKEN: NodeJS.ProcessEnv = { ...process.env, PRINT_FEED_TOKEN: undefined };

function reqWith(token: string | null) {
  return new Request("http://localhost/api/print-feed", {
    headers: token === null ? {} : { Authorization: `Bearer ${token}` },
  });
}

// Banco falso mínimo para a autenticação: só settings.findFirst.
function fakeAuthDb(printFeedToken: string | null) {
  return {
    settings: { findFirst: async () => ({ printFeedToken }) },
  } as never;
}
const DB_VAZIO = fakeAuthDb(null);
const DB_TOKEN = "token-do-banco";
const DB_COM_TOKEN = fakeAuthDb(DB_TOKEN);

// ---------------------------------------------------------------------------
// Autenticação
// ---------------------------------------------------------------------------

test("print-feed: 503 quando não há token no banco nem em PRINT_FEED_TOKEN", async () => {
  const r = await checkFeedAuth(reqWith(TOKEN), DB_VAZIO, ENV_WITHOUT_TOKEN);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 503);
});

test("print-feed: 401 sem token", async () => {
  const r = await checkFeedAuth(reqWith(null), DB_VAZIO, ENV_WITH_TOKEN);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 401);
});

test("print-feed: 401 com token errado", async () => {
  const r = await checkFeedAuth(reqWith("token-errado"), DB_VAZIO, ENV_WITH_TOKEN);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 401);
});

test("print-feed: 401 quando o header não é Bearer", async () => {
  const req = new Request("http://localhost/api/print-feed", {
    headers: { Authorization: TOKEN },
  });
  const r = await checkFeedAuth(req, DB_VAZIO, ENV_WITH_TOKEN);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 401);
});

test("print-feed: ok com o token certo (env)", async () => {
  assert.deepEqual(await checkFeedAuth(reqWith(TOKEN), DB_VAZIO, ENV_WITH_TOKEN), { ok: true });
});

test("print-feed: erro de auth nunca expõe o token", async () => {
  const r = await checkFeedAuth(reqWith("errado"), DB_VAZIO, ENV_WITH_TOKEN);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error.includes(TOKEN), false);
});

test("print-feed: autentica com o token do banco (sem env)", async () => {
  assert.deepEqual(await checkFeedAuth(reqWith(DB_TOKEN), DB_COM_TOKEN, ENV_WITHOUT_TOKEN), {
    ok: true,
  });
  const r = await checkFeedAuth(reqWith(TOKEN), DB_COM_TOKEN, ENV_WITHOUT_TOKEN);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 401);
});

test("print-feed: token do banco tem prioridade sobre PRINT_FEED_TOKEN", async () => {
  // O token do env é recusado quando o banco tem outro token.
  const r = await checkFeedAuth(reqWith(TOKEN), DB_COM_TOKEN, ENV_WITH_TOKEN);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 401);
  assert.deepEqual(await checkFeedAuth(reqWith(DB_TOKEN), DB_COM_TOKEN, ENV_WITH_TOKEN), {
    ok: true,
  });
});

test("print-feed: sem token no banco, usa PRINT_FEED_TOKEN (fallback)", async () => {
  assert.deepEqual(await checkFeedAuth(reqWith(TOKEN), DB_VAZIO, ENV_WITH_TOKEN), { ok: true });
});

// ---------------------------------------------------------------------------
// Mapeamento para o formato da ponte
// ---------------------------------------------------------------------------

test("print-feed: isSimulatedOrder detecta pedidos do checkout simulado", () => {
  assert.equal(isSimulatedOrder("TEST-ORDER-5-123"), true);
  assert.equal(isSimulatedOrder("mp-123"), false);
  assert.equal(isSimulatedOrder(null), false);
  assert.equal(isSimulatedOrder(undefined), false);
});

test("print-feed: mapFeedOrder mapeia RETIRADA para pickup e preço do item", () => {
  const f = mapFeedOrder(
    baseOrder({
      id: "c1",
      number: 7,
      fulfillment: "RETIRADA",
      items: [
        { name: "X-Caboquinho", quantity: 2, unitPriceCents: 1500, observation: "Sem banana" },
      ],
    }) as never,
  );
  assert.equal(f.type, "pickup");
  assert.equal(f.items[0].priceCents, 1500);
  assert.equal(f.items[0].observation, "Sem banana");
  assert.equal(f.paymentStatus, "paid");
  assert.equal(f.isTest, false);
});

test("print-feed: mapFeedOrder mapeia DELIVERY com endereço e bairro", () => {
  const f = mapFeedOrder(
    baseOrder({
      id: "c2",
      number: 8,
      fulfillment: "DELIVERY",
      address: "Rua Paulo Lopes, 12",
      neighborhood: "Coroado 2",
    }) as never,
  );
  assert.equal(f.type, "delivery");
  assert.equal(f.address, "Rua Paulo Lopes, 12");
  assert.equal(f.neighbourhood, "Coroado 2");
  assert.equal(f.neighborhood, "Coroado 2");
});

// ---------------------------------------------------------------------------
// Listagem (filtro: só pagos reais não impressos, mais antigos primeiro)
// ---------------------------------------------------------------------------

test("print-feed: lista só pagos reais não impressos, mais antigos primeiro", async () => {
  const { db } = makeFakeDb([
    baseOrder({ id: "novo", number: 10, createdAt: new Date("2026-12-09T14:05:00Z") }),
    baseOrder({ id: "antigo", number: 9, createdAt: new Date("2026-12-09T14:01:00Z") }),
    baseOrder({ id: "ja-impresso", number: 8, printedAt: new Date("2026-12-09T14:10:00Z") }),
    baseOrder({ id: "simulado", number: 7, mpOrderId: "TEST-ORDER-7-999" }),
    baseOrder({ id: "aguardando", number: 6, status: "AGUARDANDO_PAGAMENTO", mpOrderId: null }),
    baseOrder({ id: "recusado", number: 5, status: "RECUSADO", mpOrderId: "mp-999" }),
  ]);
  const orders = await listFeedOrders(db, false);
  assert.deepEqual(
    orders.map((o) => o.number),
    [9, 10],
  );
});

test("print-feed: printed=true lista só os já impressos", async () => {
  const { db } = makeFakeDb([
    baseOrder({ id: "a", number: 9 }),
    baseOrder({ id: "b", number: 8, printedAt: new Date("2026-12-09T14:10:00Z") }),
  ]);
  const orders = await listFeedOrders(db, true);
  assert.deepEqual(
    orders.map((o) => o.number),
    [8],
  );
});

// ---------------------------------------------------------------------------
// Marcação de impresso
// ---------------------------------------------------------------------------

test("print-feed: markOrderPrinted marca printedAt", async () => {
  const { db, orders } = makeFakeDb([baseOrder({ id: "c1", number: 7 })]);
  const updated = await markOrderPrinted(db, "c1", {
    printed: true,
    printedAt: "2026-12-09T16:00:00.000Z",
  });
  assert.ok(updated);
  assert.equal(updated.printedAt?.toISOString(), "2026-12-09T16:00:00.000Z");
  assert.equal(orders[0].printedAt?.toISOString(), "2026-12-09T16:00:00.000Z");
});

test("print-feed: markOrderPrinted aceita o número do pedido como id", async () => {
  const { db } = makeFakeDb([baseOrder({ id: "c1", number: 7 })]);
  const updated = await markOrderPrinted(db, "7", { printed: true });
  assert.ok(updated);
  assert.ok(updated.printedAt instanceof Date);
});

test("print-feed: markOrderPrinted com printed=false limpa printedAt", async () => {
  const { db } = makeFakeDb([
    baseOrder({ id: "c1", number: 7, printedAt: new Date("2026-12-09T14:10:00Z") }),
  ]);
  const updated = await markOrderPrinted(db, "c1", { printed: false });
  assert.ok(updated);
  assert.equal(updated.printedAt, null);
});

test("print-feed: markOrderPrinted retorna null para pedido inexistente", async () => {
  const { db } = makeFakeDb([baseOrder({ id: "c1", number: 7 })]);
  assert.equal(await markOrderPrinted(db, "inexistente", { printed: true }), null);
});
