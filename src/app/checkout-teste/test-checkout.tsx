"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

// Checkout de teste interno — usado SÓ quando nenhum token está conectado.
// Rotulado como simulado; nunca finge ser o Mercado Pago.
export function TestCheckout() {
  const searchParams = useSearchParams();
  const pedido = searchParams.get("pedido") ?? "";
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function confirm() {
    setLoading(true);
    const res = await fetch(`/api/payments/${pedido}/test-confirm`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setMsg(data.error ?? "Falha na confirmação de teste.");
    window.location.href = `/pedido/${pedido}`;
  }

  return (
    <div>
      <h2>Checkout de teste (simulado)</h2>
      <p>
        Nenhum token do Mercado Pago está conectado, então este é um checkout
        de teste interno. Nenhuma cobrança real é feita aqui.
      </p>
      <p>Pedido nº {pedido}</p>
      <button disabled={loading} onClick={confirm}>
        {loading ? "Confirmando…" : "Aprovar pagamento de teste (Pix)"}
      </button>
      {msg && <p style={{ color: "red" }}>{msg}</p>}
    </div>
  );
}
