"use client";
import { useState } from "react";

export function PayButton({ orderId }: { orderId: string }) {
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
      <button disabled={loading} onClick={pay}>
        {loading ? "Abrindo o Mercado Pago…" : "Pagar agora no Mercado Pago"}
      </button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}

export function RefreshButton({ orderNumber }: { orderNumber: number }) {
  const [loading, setLoading] = useState(false);
  async function refresh() {
    setLoading(true);
    await fetch(`/api/payments/${orderNumber}/refresh`, { method: "POST" });
    setLoading(false);
    window.location.reload();
  }
  return (
    <button className="secondary" disabled={loading} onClick={refresh}>
      {loading ? "Consultando…" : "Atualizar status do pagamento"}
    </button>
  );
}
