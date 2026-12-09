// Ações da página do pedido (cliente): pagar, conferir o pagamento
// e imprimir o cupom. Só o visual mudou — a lógica é a mesma.
"use client";
import { useState } from "react";
import { PrintReceiptOverlay, type ReceiptOrderData } from "@/components/receipt";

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
function PrinterIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9V2h12v7" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" />
    </svg>
  );
}

export function PayButton({ orderId, label = "Pagar com Mercado Pago" }: { orderId: string; label?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function pay() {
    setLoading(true);
    setError("");
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error ?? "Falha ao criar o pagamento.");
    window.location.href = data.checkoutUrl;
  }
  return (
    <div>
      <button type="button" className="mp-btn" disabled={loading} onClick={pay}>
        <CardIcon size={20} />
        {loading ? "Abrindo…" : label}
      </button>
      {error && (
        <p role="alert" className="error-msg">
          {error}
        </p>
      )}
    </div>
  );
}

export function RefreshButton({ orderNumber, label = "Atualizar status do pagamento" }: { orderNumber: number; label?: string }) {
  const [loading, setLoading] = useState(false);
  async function refresh() {
    setLoading(true);
    await fetch(`/api/payments/${orderNumber}/refresh`, { method: "POST" });
    setLoading(false);
    window.location.reload();
  }
  return (
    <button type="button" className="btn-pill btn-full" disabled={loading} onClick={refresh}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        <RefreshIcon size={19} />
        {loading ? "Conferindo…" : label}
      </span>
    </button>
  );
}

/** Botão "Imprimir pedido" do cliente: abre a prévia do cupom de
 *  80mm — sem marcar nada no servidor (a impressão do cliente nunca
 *  marca o cupom da loja como impresso). */
export function PrintOrderButton({ order }: { order: ReceiptOrderData }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-pill-outline btn-full" onClick={() => setOpen(true)}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <PrinterIcon size={19} />
          Imprimir pedido
        </span>
      </button>
      {open && <PrintReceiptOverlay order={order} onClose={() => setOpen(false)} />}
    </>
  );
}
