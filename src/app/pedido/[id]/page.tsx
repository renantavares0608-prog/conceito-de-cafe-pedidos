// Página do pedido — port fiel da tela de pedido do app original
// (ts-spaces/conceito-de-cafe-pedidos/client/src/App.tsx): telas de
// pagamento confirmado / pendente / não aprovado, resumo do pedido
// com líderes pontilhados, botão verde do WhatsApp e botão azul do
// Mercado Pago. A lógica (pagamento, refresh, WhatsApp) não mudou.
import { prisma } from "@/lib/prisma";
import { formatBRL } from "@/lib/menu-data";
import { buildWhatsAppLink, whatsappOrderMessage } from "@/lib/orders";
import { methodLabel } from "@/lib/receipt";
import { receiptTotals } from "@/components/receipt";
import { PayButton, PrintOrderButton, RefreshButton } from "./actions";

export const dynamic = "force-dynamic";

function CheckIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
function HourglassIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 22h14" />
      <path d="M5 2h14" />
      <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
      <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
    </svg>
  );
}
function XCircleIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  );
}
function MessageIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}
function CardIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </svg>
  );
}
function RefreshIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

export default async function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { status?: string } }) {
  const n = Number(params.id);
  const order = await prisma.order.findFirst({
    where: Number.isInteger(n) ? { number: n } : { id: params.id },
    include: { items: true },
  });

  const receiptData = order
    ? {
        number: order.number,
        createdAt: order.createdAt.toISOString(),
        customerName: order.customerName,
        fulfillment: order.fulfillment,
        address: order.address,
        neighborhood: order.neighborhood,
        notes: order.notes,
        items: order.items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          unitPriceCents: i.unitPriceCents,
          observation: i.observation,
        })),
        totalCents: order.totalCents,
        paymentMethod: order.paymentMethod,
        status: order.status,
      }
    : null;

  const isPaid = order?.status === "PAGO";
  const waLink =
    order && isPaid
      ? buildWhatsAppLink(
          "5592992971713",
          whatsappOrderMessage({
            number: order.number,
            customerName: order.customerName,
            fulfillment: order.fulfillment,
            address: order.address,
            neighborhood: order.neighborhood,
            items: order.items,
            totalCents: order.totalCents,
            paymentMethod: order.paymentMethod,
          }),
        )
      : null;

  const { subtotal, deliveryFee } = receiptData ? receiptTotals(receiptData) : { subtotal: 0, deliveryFee: null };

  const summary = order ? (
    <div className="owner-card order-summary-card">
      <ul className="order-summary-list">
        {order.items.map((it) => (
          <li key={it.id}>
            <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span>
                {it.quantity}x {it.name}
                {it.observation && <span className="obs">Obs: {it.observation}</span>}
              </span>
              <span className="menu-leader" aria-hidden="true" />
              <span style={{ fontWeight: 600 }}>{formatBRL(it.unitPriceCents * it.quantity)}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="order-summary-totals">
        <p className="total-row">
          <span>Subtotal</span>
          <span>{formatBRL(subtotal)}</span>
        </p>
        {order.fulfillment === "DELIVERY" && (
          <p className="total-row">
            <span>Taxa de entrega</span>
            <span>{deliveryFee !== null ? formatBRL(deliveryFee) : "a confirmar"}</span>
          </p>
        )}
        <p className="grand-row">
          <span>Total</span>
          <span>{formatBRL(order.totalCents)}</span>
        </p>
        <p className="total-row">
          <span>{order.fulfillment === "DELIVERY" ? "Entrega" : "Retirada"}</span>
          <span>{order.customerName}</span>
        </p>
        {order.paymentMethod && (
          <p className="total-row">
            <span>Forma de pagamento</span>
            <span>{methodLabel(order.paymentMethod)}</span>
          </p>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div className="min-h-screen">
      <main className="order-main">
        <a href="/" className="back-link">
          ← Voltar à loja
        </a>

        {!order && (
          <p className="error-msg" style={{ marginTop: 32 }}>
            Pedido nº {params.id} não encontrado.
          </p>
        )}

        {order && isPaid && (
          <div className="rise-in">
            <p className="status-hero">
              <span className="status-circle green">
                <CheckIcon size={22} />
              </span>
              Pagamento confirmado!
            </p>
            <p className="owner-sub">
              O pagamento do pedido nº {order.number} foi confirmado. Agora
              envie o pedido para a loja no WhatsApp — ele já vai completo
              e escrito.
            </p>
            {summary}
            <a href={waLink ?? "#"} target="_blank" rel="noreferrer" className="wa-btn">
              <MessageIcon size={20} />
              Enviar pedido no WhatsApp
            </a>
            <p className="wa-note">WhatsApp da loja: (92) 99297-1713</p>
            {receiptData && (
              <div className="order-page-actions">
                <PrintOrderButton order={receiptData} />
              </div>
            )}
          </div>
        )}

        {order && order.status === "PENDENTE" && (
          <div className="rise-in">
            <p className="status-hero">
              <span className="status-circle amber">
                <HourglassIcon size={22} />
              </span>
              Pagamento pendente
            </p>
            <p className="owner-sub">
              Recebemos o seu pagamento, mas ele ainda está aguardando a confirmação do Mercado Pago (no boleto, isso pode levar de 1 a 2 dias úteis). Assim que for confirmado, o botão do WhatsApp aparece aqui.
            </p>
            {summary}
            <div className="order-page-actions">
              <RefreshButton orderNumber={order.number} label="Conferir o pagamento de novo" />
            </div>
          </div>
        )}

        {order && order.status === "AGUARDANDO_PAGAMENTO" && (
          <div className="rise-in">
            {searchParams.status === "sucesso" ? (
              <>
                <p className="status-hero">
                  <span className="status-circle amber">
                    <HourglassIcon size={22} />
                  </span>
                  Pagamento pendente
                </p>
                <p className="owner-sub">
                  Você voltou da tela de pagamento aprovado, mas a confirmação oficial ainda não chegou ao servidor. O pedido só é marcado como pago quando o Mercado Pago confirma — confira de novo em alguns instantes.
                </p>
                {summary}
                <div className="order-page-actions">
                  <RefreshButton orderNumber={order.number} label="Conferir o pagamento de novo" />
                </div>
              </>
            ) : (
              <>
                <h2 style={{ fontSize: 24, margin: "24px 0 0" }}>Pedido nº {order.number}</h2>
                <p className="owner-sub">
                  Agora é a etapa do pagamento: você paga no checkout do Mercado Pago — Pix, cartão ou boleto — e, com o pagamento confirmado, envia o pedido para a loja no WhatsApp.
                </p>
                {summary}
                <div className="order-page-actions">
                  <PayButton orderId={order.id} label="Pagar com Mercado Pago" />
                  <RefreshButton orderNumber={order.number} label="Conferir o pagamento de novo" />
                </div>
              </>
            )}
          </div>
        )}

        {order && order.status === "RECUSADO" && (
          <div className="rise-in">
            <p className="status-hero">
              <span className="status-circle red">
                <XCircleIcon size={22} />
              </span>
              Pagamento não aprovado
            </p>
            <p className="owner-sub">
              O pagamento do pedido nº {order.number} não foi aprovado. Nenhuma
              cobrança foi feita — você pode tentar de novo com a mesma ou
              outra forma de pagamento.
            </p>
            {summary}
            <div className="order-page-actions">
              <PayButton orderId={order.id} label="Tentar pagar de novo" />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
