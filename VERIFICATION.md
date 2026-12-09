# VERIFICATION.md — Conceito de Café — Pedidos (portátil)

Data: 2026-12-09 (UTC). Ambiente: Ubuntu, Node v24.22.1, npm 10.9.4,
PostgreSQL 16 (instalado via apt durante esta verificação), Prisma 5.22.0,
Next.js 14.2.35. Nada aqui é deploy, pagamento real ou token real.

## 1. Estrutura criada

```
conceito-de-cafe-pedidos-portable/
  package.json, tsconfig.json, next.config.mjs, .env.example, .gitignore
  prisma/schema.prisma
  prisma/migrations/0001_init/migration.sql
  prisma/seed.ts
  scripts/with-prisma-env.sh
  src/lib/menu-data.ts      (112 itens: verificados + 29 TODO)
  src/lib/prisma.ts src/lib/auth.ts src/lib/mercadopago.ts
  src/lib/mp-status.ts src/lib/orders.ts src/lib/receipt.ts
  src/lib/orders.test.ts    (9 testes de domínio)
  src/lib/owner-guard.ts
  src/app/layout.tsx src/app/page.tsx src/app/globals.css
  src/app/pedido/[id]/page.tsx + actions.tsx
  src/app/checkout-teste/page.tsx + test-checkout.tsx
  src/app/imprimir/[id]/page.tsx + print-button.tsx
  src/app/imprimir/teste/page.tsx
  src/app/dono/page.tsx
  src/app/api/menu/route.ts
  src/app/api/orders/route.ts src/app/api/orders/[id]/route.ts
  src/app/api/payments/route.ts
  src/app/api/payments/[id]/refresh/route.ts
  src/app/api/payments/[id]/test-confirm/route.ts
  src/app/api/webhook/mercadopago/route.ts
  src/app/api/owner/login/route.ts src/app/api/owner/status/route.ts
  src/app/api/owner/menu/route.ts src/app/api/owner/settings/route.ts
  src/app/api/owner/summary/route.ts src/app/api/owner/statement/route.ts
  src/app/api/owner/orders/route.ts
```

## 2. Testes de domínio — 9/9

Comando: `npx tsx --test src/lib/orders.test.ts` → **9 pass, 0 fail**.

Cobertura: 112 itens sem códigos duplicados; preços corrigidos
(TAP-20 R$ 10,00 com tucumã e queijo; TAP-27 R$ 20,00; XCAB R$ 15,00);
itens sem preço marcados como a confirmar (29, todos pães); total do
pedido (itens + taxa); carrinho recusa item sem preço; mapeamento de
status do Mercado Pago (processed→PAGO, processing/waiting→PENDENTE,
failed/canceled→RECUSADO); mensagem de WhatsApp; resumo do dia no fuso
de Manaus; cupom de 80mm.

Bugs reais encontrados e corrigidos durante a verificação:
1. O teste importava `mercadopago.ts`, que puxa o Prisma Client ainda não
   gerado → o mapeamento de status foi isolado em `src/lib/mp-status.ts`
   (puro, sem dependência do banco).
2. `formatBRL` usava o espaço inquebrável do `toLocaleString("pt-BR")`
   (“R$ 15,00”), que quebrava asserções — normalizado para espaço comum.
3. Build falhou em `/checkout-teste` (`useSearchParams()` sem Suspense) →
   página dividida em server component + client component com Suspense.

## 3. Prisma — engines (bloqueio real, com workaround)

Comando direto `npx prisma validate` / `prisma generate` falhou com
`ECONNRESET` (o downloader do Prisma via Node fetch através do proxy).
É o mesmo bloqueio das Phases 1/2 do AURA 2.0.

Workaround aplicado: os engines já estavam em cache
(`~/.cache/prisma/master/605197351a3c8bdd595af2d2a9bc3025bca48ea2/debian-openssl-3.0.x/`
com `query-engine` e `schema-engine`) e a biblioteca
`libquery_engine-debian-openssl-3.0.x.so.node` foi copiada de
`~/workspace/aura-2/node_modules/@prisma/engines/` para este repo.
`scripts/with-prisma-env.sh` exporta `PRISMA_SCHEMA_ENGINE_BINARY`,
`PRISMA_QUERY_ENGINE_BINARY` e `PRISMA_QUERY_ENGINE_LIBRARY`.

Resultados com o wrapper:
- `prisma validate` sem `DATABASE_URL` → erro P1012 (esperado: variável
  ausente). Com `.env` presente → **“The schema at prisma/schema.prisma
  is valid”**, exit 0.
- `prisma generate` → **Generated Prisma Client v5.22.0**, exit 0.

## 4. PostgreSQL local — instalado, migração e seed reais

Bloqueios reais encontrados e corrigidos:
- `apt-get update` travou por mais de 2 minutos sem saída: o espelho
  `http://mirror.cogentco.com/pub/linux/ubuntu` em
  `/etc/apt/sources.list.d/ubuntu.sources` estava travando (mesmo problema
  da Phase 2 do AURA). Fix: removida a URI do cogentco, mantido só o
  Azure; depois disso `apt-get update` levou ~10s.
- `postgresql` instalado (16+257build1.1); o cluster ficou `down` porque
  `policy-rc.d` negou o auto-start; iniciado com
  `pg_ctlcluster 16 main start` → online, porta 5432.

Banco de desenvolvimento: role `cafe_app` + database `cafe_dev`, senha
aleatória gerada com `openssl rand -hex 16`, guardada só em `.env`
(modo 600, gitignorado). **Nenhuma senha é reproduzida neste arquivo.**

- `prisma migrate deploy` → **“All migrations have been successfully
  applied”**, migration `0001_init`, exit 0.
- Seed: `npx tsx prisma/seed.ts` direto **não carregou o `.env`** (o tsx
  não lê `.env` sozinho) e falhou silenciosamente na primeira tentativa
  (o exit capturado era do `tail`, não do seed). Rodado com
  `node --env-file=.env ./node_modules/tsx/dist/cli.mjs prisma/seed.ts` →
  **“Seed OK: {categories:5, menuItems:112, todo:29, orders:0}”**, exit 0.
- Confirmação direta por `psql` (não só via Prisma):
  `categories 5, menu_items 112, todo 29, orders 0, settings 1`.
  Preços conferidos: TAP-20 = 1000, TAP-27 = 2000, XCAB = 1500,
  TAP-08 = 1100, PAO-74 = 2200, PAO-41 = NULL (a confirmar).
- Segunda execução do seed → ainda 112 itens (idempotente).

## 5. Typecheck e build

- `npx tsc --noEmit` → **exit 0, sem erros** (após corrigir 3 erros: dois
  imports de `print-button` com caminho errado e o tipo `MpOrderStatus`
  não importado em `mercadopago.ts`).
- `npm run build` → **Compiled successfully, exit 0**. Rotas: `/`,
  `/pedido/[id]`, `/checkout-teste`, `/dono`, `/imprimir/[id]`,
  `/imprimir/teste`, 13 rotas de API (menu, orders, payments, refresh,
  test-confirm, webhook, owner login/status/menu/settings/summary/
  statement/orders).

## 6. Runtime local — fluxo completo (HTTP 200 + APIs)

Servidor: `next start -p 3100` com `.env`. Resultados reais:

| Check | Resultado |
|---|---|
| `GET /` | HTTP 200 |
| `GET /api/menu` | 112 itens |
| `POST /api/orders` XCAB x1 + TAP-09 x2 | pedido nº 1, totalCents **3700**, `AGUARDANDO_PAGAMENTO` |
| `POST /api/orders` com PAO-41 (sem preço) | recusado: “sem preço confirmado e não pode entrar no pedido” |
| `POST /api/payments` (sem token) | `mode: "simulado"`, `mpOrderId: TEST-ORDER-1-…`, checkout `/checkout-teste?pedido=1` |
| `POST /api/payments/1/test-confirm` | status **PAGO**, `paymentMethod: "Pix (teste)"`, `paidAt` preenchido |
| `GET /api/orders/1` | `PAGO`, totalCents 3700 |
| `POST /api/webhook/mercadopago` (notificação sem order no banco) | `{"ok":true,"ignored":true}` |
| `POST /api/payments/1/refresh` (pedido simulado) | devolve o pedido + nota “Checkout simulado” (sem chamar o Mercado Pago) |
| `GET /api/owner/settings` sem sessão | **401** |
| `POST /api/owner/login` (primeiro acesso) | `{"ok":true,"firstAccess":true}` — senha de teste criada **só no banco de desenvolvimento** |
| `GET /api/owner/summary` (com sessão) | dia: 1 pedido, total 3700, faturamento 3700, data `2026-12-08` (Manaus) |
| `GET /api/owner/statement?group=day` | 1 linha: período `2026-12-08`, 1 pedido, total 3700, faturamento 3700 |
| `POST /api/owner/orders` (marcar impresso) | `printedAt` preenchido |
| `PUT /api/owner/menu` PAO-41 → R$ 9,00 | item atualizado, `needsConfirmation: false` |
| `GET /imprimir/1`, `GET /dono` | HTTP 200 |

Estado deixado no banco de desenvolvimento (não é dado de produção):
pedido nº 1 pago (teste), senha do dono de teste criada, PAO-41 com
preço de teste R$ 9,00. O banco de desenvolvimento pode ser recriado a
qualquer momento com `migrate deploy` + `seed`.

## 7. O que NÃO foi verificado aqui

- **Nenhum deploy** (Vercel ou outra hospedagem) — não foi feito.
- **Nenhum pagamento real** no Mercado Pago — nenhum token real foi usado;
  o caminho real (`POST /v1/orders`) existe no código, mas só foi
  exercido o modo simulado.
- **Nenhum webhook real** — depende de URL pública.
- **Nenhuma impressão física** — o cupom foi verificado como texto/HTML
  (`/imprimir/1` HTTP 200), não numa térmica real.
- **29 pães sem preço/recheio verificado** — marcados como a confirmar;
  precisam da confirmação do dono antes de ir ao ar.
- O PostgreSQL local vive em `/var/lib/postgresql` e **não sobrevive a
  uma troca de VM**; artefatos duráveis: este repositório, as migrações
  e o seed.
