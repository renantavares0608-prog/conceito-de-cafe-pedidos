// Cupom de 80mm (impressora térmica) em HTML — port fiel do Receipt /
// TestReceipt do app original (ts-spaces/conceito-de-cafe-pedidos).
// Sempre preto no branco, como sai na térmica, qualquer que seja o tema.
"use client";
import { useEffect } from "react";
import { formatBRL } from "@/lib/menu-data";
import { methodLabel } from "@/lib/receipt";

export interface ReceiptOrderData {
  number: number;
  createdAt: string;
  customerName: string;
  fulfillment: string;
  address?: string | null;
  neighborhood?: string | null;
  notes?: string | null;
  items: { name: string; quantity: number; unitPriceCents: number; observation?: string | null }[];
  totalCents: number;
  paymentMethod?: string | null;
  status: string;
}

function manaussDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Manaus",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function receiptTotals(order: ReceiptOrderData): { subtotal: number; deliveryFee: number | null } {
  const subtotal = order.items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
  // A taxa não é guardada separada no pedido: é a diferença entre o
  // total e a soma dos itens (só existe em delivery).
  const fee = order.fulfillment === "DELIVERY" ? order.totalCents - subtotal : null;
  return { subtotal, deliveryFee: fee !== null && fee > 0 ? fee : null };
}

export function ReceiptCoupon({ order }: { order: ReceiptOrderData }) {
  const when = manaussDateTime(order.createdAt);
  const { subtotal, deliveryFee } = receiptTotals(order);
  return (
    <div className="receipt-print-area">
      <p className="receipt-title">Conceito de Café</p>
      <p className="receipt-center">Rua Paulo Lopes, nº 12, Coroado 2, Manaus/AM</p>
      <p className="receipt-center">WhatsApp (92) 99297-1713</p>
      <div aria-hidden="true" className="receipt-divider" />
      <p className="receipt-row">
        <span className="font-bold">Pedido nº {order.number}</span>
        <span>{when}</span>
      </p>
      <p className="receipt-line">
        Cliente: <span className="font-bold">{order.customerName}</span>
      </p>
      {order.fulfillment === "DELIVERY" ? (
        <>
          <p className="receipt-line">Entrega: DELIVERY</p>
          {order.address && <p className="receipt-line">Endereço: {order.address}</p>}
          {order.neighborhood && <p className="receipt-line">Bairro: {order.neighborhood}</p>}
        </>
      ) : (
        <p className="receipt-line">Entrega: RETIRADA NO LOCAL</p>
      )}
      <div aria-hidden="true" className="receipt-divider" />
      <ul className="receipt-items">
        {order.items.map((it, idx) => (
          <li key={idx}>
            <span className="receipt-row">
              <span>
                {it.quantity}x {it.name}
              </span>
              <span className="font-bold">{formatBRL(it.unitPriceCents * it.quantity)}</span>
            </span>
            <span className="receipt-small">
              {it.quantity} × {formatBRL(it.unitPriceCents)} cada
            </span>
            {it.observation && <span className="receipt-small">Obs: {it.observation}</span>}
          </li>
        ))}
      </ul>
      {order.notes && <p className="receipt-line">Observações: {order.notes}</p>}
      <div aria-hidden="true" className="receipt-divider" />
      <p className="receipt-row">
        <span>Subtotal</span>
        <span>{formatBRL(subtotal)}</span>
      </p>
      {order.fulfillment === "DELIVERY" && (
        <p className="receipt-row">
          <span>Taxa de entrega</span>
          <span>{deliveryFee !== null ? formatBRL(deliveryFee) : "a confirmar"}</span>
        </p>
      )}
      <p className="receipt-row receipt-total">
        <span>TOTAL</span>
        <span>{formatBRL(order.totalCents)}</span>
      </p>
      <div aria-hidden="true" className="receipt-divider" />
      <p className="receipt-row">
        <span>Pagamento</span>
        <span>{methodLabel(order.paymentMethod)}</span>
      </p>
      {order.status === "PAGO" && (
        <p className="receipt-center receipt-paid">*** Pago ***</p>
      )}
      <p className="receipt-center">Obrigado pela preferência!</p>
    </div>
  );
}

/** Prévia do cupom: mostra o cupom de 80mm na tela e abre a janela de
 *  impressão do aparelho — igual ao PrintReceiptOverlay do original.
 *  `onPrint` dispara quando a impressão é acionada (o dono usa para
 *  marcar o pedido como impresso no servidor; o cliente não passa
 *  nada, então imprimir pelo cliente nunca marca o cupom da loja). */
export function PrintReceiptOverlay({
  order,
  onClose,
  onPrint,
}: {
  order: ReceiptOrderData;
  onClose: () => void;
  onPrint?: (order: ReceiptOrderData) => void;
}) {
  useEffect(() => {
    const t = window.setTimeout(() => {
      onPrint?.(order);
      window.print();
    }, 400);
    return () => window.clearTimeout(t);
    // Dispara uma vez, ao abrir a prévia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="print-overlay" role="dialog" aria-label={`Comprovante do pedido nº ${order.number}`}>
      <div className="print-overlay-inner">
        <div className="print-overlay-actions">
          <button
            type="button"
            onClick={() => {
              onPrint?.(order);
              window.print();
            }}
            className="btn-accent-pill"
          >
            ⎙ Imprimir
          </button>
          <button type="button" onClick={onClose} className="btn-overlay-close">
            ✕ Fechar
          </button>
        </div>
        <p className="print-overlay-note">
          Prévia do cupom de 80mm. Na tela de impressão do aparelho,
          escolha a impressora térmica da loja.
        </p>
        <div className="print-overlay-receipt">
          <ReceiptCoupon order={order} />
        </div>
      </div>
    </div>
  );
}

export function TestReceiptCoupon({
  printerName,
  printerIp,
  printerPort,
}: {
  printerName: string | null;
  printerIp: string | null;
  printerPort: number;
}) {
  const when = new Date().toLocaleString("pt-BR", {
    timeZone: "America/Manaus",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div className="receipt-print-area">
      <p className="receipt-title">Conceito de Café</p>
      <p className="receipt-center">Rua Paulo Lopes, nº 12, Coroado 2, Manaus/AM</p>
      <p className="receipt-center">WhatsApp (92) 99297-1713</p>
      <div aria-hidden="true" className="receipt-divider" />
      <p className="receipt-center receipt-test-title">Teste de impressão</p>
      <p className="receipt-center">{when}</p>
      <div aria-hidden="true" className="receipt-divider" />
      <p className="receipt-row">
        <span>Impressora</span>
        <span className="font-bold">{printerName ?? "Sem nome salvo"}</span>
      </p>
      <p className="receipt-row">
        <span>IP na rede da loja</span>
        <span className="font-bold">{printerIp ?? "Não informado"}</span>
      </p>
      <p className="receipt-row">
        <span>Porta</span>
        <span className="font-bold">{printerPort}</span>
      </p>
      <div aria-hidden="true" className="receipt-divider" />
      <p className="receipt-center">
        Se este cupom saiu na impressora da loja, a impressão está
        funcionando.
      </p>
      <p className="receipt-center">Obrigado!</p>
    </div>
  );
}

export function PrintTestReceiptOverlay({
  printerName,
  printerIp,
  printerPort,
  onClose,
}: {
  printerName: string | null;
  printerIp: string | null;
  printerPort: number;
  onClose: () => void;
}) {
  useEffect(() => {
    const t = window.setTimeout(() => {
      window.print();
    }, 400);
    return () => window.clearTimeout(t);
    // Dispara uma vez, ao abrir a prévia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="print-overlay" role="dialog" aria-label="Cupom de teste de impressão">
      <div className="print-overlay-inner">
        <div className="print-overlay-actions">
          <button type="button" onClick={() => window.print()} className="btn-accent-pill">
            ⎙ Imprimir
          </button>
          <button type="button" onClick={onClose} className="btn-overlay-close">
            ✕ Fechar
          </button>
        </div>
        <p className="print-overlay-note">
          Prévia do cupom de teste de 80mm. Na tela de impressão do
          aparelho, escolha a impressora térmica da loja.
        </p>
        <div className="print-overlay-receipt">
          <TestReceiptCoupon printerName={printerName} printerIp={printerIp} printerPort={printerPort} />
        </div>
      </div>
    </div>
  );
}
