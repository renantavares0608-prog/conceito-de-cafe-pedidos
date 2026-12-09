# Conceito de Café — Pedidos (versão portátil)

Aplicativo de pedidos do **Conceito de Café** (Rua Paulo Lopes, nº 12, Coroado 2,
Manaus/AM — WhatsApp (92) 99297-1713), em versão portátil e implantável:
**Next.js 14 + TypeScript + Prisma + PostgreSQL**, com pagamento **Mercado Pago
Checkout Pro via Orders API**.

Esta é a versão portátil do aplicativo que roda no Muse (que não tem link
público). O código aqui é independente e pode ser hospedado — por exemplo,
na **Vercel + um PostgreSQL hospedado** (Neon, Supabase, Railway).

## O que o app faz

- **Catálogo** com os 112 itens do cardápio (tapiocas nº 01–29, tapiocas estilo
  pizza nº 30–38, pães recheados nº 40–75, bebidas e sucos, X-Caboquinho),
  busca, carrinho com quantidades e observações por item.
- **Pedido** com delivery (Coroado e bairros próximos) ou retirada no local.
  O total é recalculado no servidor a partir dos preços do banco.
- **Pagamento** no Mercado Pago (Pix, cartão, boleto) via Orders API
  (`POST /v1/orders`, `checkout_url`). A confirmação é **só no servidor**
  (consulta à Orders API / webhook); a tela de retorno nunca marca o pedido
  como pago sozinha. Sem token conectado, o app usa um checkout de teste
  interno, claramente rotulado como simulado.
- **Botão de WhatsApp** com o pedido completo, liberado só após o pagamento
  confirmado.
- **Área do dono** (`/dono`, com senha criada no primeiro acesso, guardada só
  como hash scrypt, sessão de 12h): editar nome, descrição, preço e
  disponibilidade do cardápio; configurar tokens de teste/produção e o modo
  de pagamento; taxa de entrega; impressora (nome, IP, porta 9100);
  **Resumo do dia** (zera sozinho todo dia, fuso de Manaus) e **Extrato**
  por dia/mês/ano; lista de pedidos com impressão.
- **Impressão**: cupom de 80mm (térmica) com botão “Imprimir pedido”, e
  **Modo cozinha** na Área do dono que verifica pedidos pagos a cada 5s e
  imprime sozinho os novos (uma única vez). A impressão usa a janela do
  navegador no aparelho ligado à impressora.

## Cardápio — o que é verificado e o que falta

Os preços e nomes vieram do site da loja e da foto do cardápio impresso
enviada pelo dono (2026-12-08). Correções da foto já aplicadas: tapioca
nº 20 = tucumã e queijo **R$ 10,00**; nº 27 = **R$ 20,00**.

**29 pães recheados estão marcados como “a confirmar”** (recheio e preço não
verificados — nenhum valor foi inventado). Eles entram no banco com
`priceCents = NULL` e `needsConfirmation = true`, aparecem como
“Preço a confirmar” e **não podem entrar em pedidos** até o dono corrigir
o nome e o preço na Área do dono. Veja `src/lib/menu-data.ts`.

Horários da loja: seg 14/12/2026 só retirada/delivery; ter–sáb 6h–19h;
dom 6h–13h. Taxa de entrega: “a confirmar” (campo na Área do dono).

## Rodar localmente

Pré-requisitos: Node.js 20+, PostgreSQL (local ou hospedado).

```bash
npm install
cp .env.example .env   # preencha DATABASE_URL e OWNER_SESSION_SECRET
npx prisma migrate deploy
npx tsx prisma/seed.ts # 5 categorias, 112 itens, 0 pedidos
npm run dev            # http://localhost:3000
```

Outros comandos: `npm run build`, `npm start`, `npm test` (testes de
domínio), `npm run typecheck`, `npx prisma validate`.

> **Prisma neste ambiente:** o downloader do Prisma falha com `ECONNRESET`
> (Node fetch através do proxy), enquanto o `curl` funciona. Os engines já
> estão em cache (`~/.cache/prisma/...`); use
> `./scripts/with-prisma-env.sh prisma <comando>` se o comando direto
> falhar. Detalhes em `VERIFICATION.md`.

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | PostgreSQL (obrigatória) |
| `NEXT_PUBLIC_APP_URL` | URL pública do app — retorno do checkout; sem ela, o cliente não volta sozinho ao app após pagar |
| `MP_TEST_ACCESS_TOKEN` / `MP_PROD_ACCESS_TOKEN` | Fallback do servidor; o token do banco (Área do dono) tem prioridade. Nunca commite valores reais |
| `OWNER_SESSION_SECRET` | Segredo dos cookies de sessão do dono |

## Publicar (Vercel + PostgreSQL hospedado)

1. Crie um banco PostgreSQL hospedado (Neon, Supabase ou Railway) e copie a
   `DATABASE_URL`.
2. Suba este repositório para o GitHub.
3. Na Vercel, importe o repositório (framework: Next.js). Defina as
   variáveis de ambiente: `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`
   (o domínio da Vercel), `OWNER_SESSION_SECRET` (gere um aleatório).
4. Rode as migrações contra o banco de produção:
   `DATABASE_URL="..." npx prisma migrate deploy` e o seed
   (`npx tsx prisma/seed.ts`).
5. No Mercado Pago Developers, na aplicação da loja: ative o ambiente de
   produção, copie o **Access Token de produção** e cole na Área do dono
   do app publicado, junto com o endereço público de retorno. Mude o modo
   para **Produção** e faça um pedido real de valor baixo para validar.
6. Configure o **webhook** no painel do Mercado Pago apontando para
   `https://seu-app.vercel.app/api/webhook/mercadopago` (tópico de orders).
   Sem webhook público, a confirmação depende da reconsulta ao voltar
   para o app (botão “Atualizar status do pagamento”).

## Limitações honestas (o que foi testado e o que não foi)

- **Testado aqui (ver `VERIFICATION.md`):** testes de domínio 9/9;
  `prisma validate`, `migrate deploy` e `seed` contra PostgreSQL 16 local
  (contagens confirmadas por `psql` direto, seed idempotente); `tsc`
  limpo; `next build` passou; runtime local com HTTP 200 e fluxo completo
  (pedido → pagamento simulado → pago → resumo/extrato → impressão marcada
  → edição de cardápio), com autenticação da Área do dono recusando
  chamadas sem sessão (401).
- **NÃO testado:** deploy na Vercel ou em qualquer hospedagem; pagamento
  real no Mercado Pago (nenhum token real foi usado); webhook real do
  Mercado Pago (depende de URL pública); impressão física numa térmica
  real; 29 pães com preço/recheio a confirmar.
- O PostgreSQL instalado para os testes vive em `/var/lib/postgresql` e
  **não sobrevive a uma troca de VM**; os artefatos duráveis são este
  repositório, as migrações e o seed. O `.env` local tem senha aleatória
  e não é commitado.
- Pix: só aparece no checkout de **produção** e com **chave Pix
  cadastrada** na conta da loja; no checkout de teste o Pix não é
  oferecido (regra do Mercado Pago).
