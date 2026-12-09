"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatBRL } from "@/lib/menu-data";

interface Settings {
  paymentMode: string;
  mpTestConnected: boolean;
  mpProdConnected: boolean;
  returnBaseUrl: string | null;
  deliveryFeeCents: number | null;
  printerName: string | null;
  printerIp: string | null;
  printerPort: number;
}
interface OrderItem { id: string; name: string; quantity: number; unitPriceCents: number; observation: string | null }
interface Order {
  id: string; number: number; customerName: string; fulfillment: string;
  address: string | null; neighborhood: string | null; totalCents: number;
  status: string; paymentMethod: string | null; paidAt: string | null;
  printedAt: string | null; createdAt: string; items: OrderItem[];
}

export default function OwnerPage() {
  const [status, setStatus] = useState<{ authenticated: boolean; hasPassword: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [summary, setSummary] = useState<{ day: { orders: number; totalCents: number; revenueCents: number; date: string }; all: { orders: number; totalCents: number; revenueCents: number } } | null>(null);
  const [statementGroup, setStatementGroup] = useState("day");
  const [statement, setStatement] = useState<{ period: string; orders: number; totalCents: number; revenueCents: number }[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [menu, setMenu] = useState<{ code: string; name: string; description: string | null; priceCents: number | null; available: boolean; needsConfirmation: boolean }[]>([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [kitchen, setKitchen] = useState(false);
  const printedRef = useRef<Set<number>>(new Set());

  const loadAll = useCallback(async () => {
    const [s, sum, st, ord, m] = await Promise.all([
      fetch("/api/owner/settings").then((r) => r.json()),
      fetch("/api/owner/summary").then((r) => r.json()),
      fetch(`/api/owner/statement?group=${statementGroup}`).then((r) => r.json()),
      fetch("/api/owner/orders").then((r) => r.json()),
      fetch("/api/menu").then((r) => r.json()),
    ]);
    if (s.settings) setSettings(s.settings);
    if (sum.day) setSummary(sum);
    if (st.rows) setStatement(st.rows);
    if (ord.orders) setOrders(ord.orders);
    if (m.categories) setMenu(m.categories.flatMap((c: { items: unknown[] }) => c.items));
  }, [statementGroup]);

  useEffect(() => {
    fetch("/api/owner/status")
      .then((r) => r.json())
      .then((d) => {
        setStatus(d);
        if (d.authenticated) loadAll();
      });
  }, [loadAll]);

  // Modo cozinha: confere pedidos a cada 5s; com impressão automática ligada,
  // abre o cupom do pedido pago novo e dispara a impressão uma única vez.
  useEffect(() => {
    if (!status?.authenticated || !kitchen) return;
    const t = setInterval(async () => {
      const res = await fetch("/api/owner/orders").then((r) => r.json());
      if (!res.orders) return;
      setOrders(res.orders);
      const fresh = res.orders.find((o: Order) => o.status === "PAGO" && !o.printedAt && !printedRef.current.has(o.number));
      if (fresh) {
        printedRef.current.add(fresh.number);
        window.open(`/imprimir/${fresh.number}`, "_blank");
        await fetch("/api/owner/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: fresh.id, printed: true }),
        });
      }
    }, 5000);
    return () => clearInterval(t);
  }, [status?.authenticated, kitchen]);

  async function login() {
    setError("");
    const res = await fetch("/api/owner/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Falha no login.");
    setStatus({ authenticated: true, hasPassword: true });
    loadAll();
  }

  async function logout() {
    await fetch("/api/owner/login", { method: "DELETE" });
    window.location.reload();
  }

  async function saveSettings(patch: Record<string, unknown>) {
    const res = await fetch("/api/owner/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Falha ao salvar.");
    if (data.settings) setSettings(data.settings);
  }

  if (!status) return <p>Carregando…</p>;

  if (!status.authenticated) {
    return (
      <div>
        <h2>Área do dono</h2>
        <p>{status.hasPassword ? "Entre com a senha do dono." : "Crie a senha do dono no primeiro acesso. Guarde bem: sem ela não dá para entrar nas configurações."}</p>
        <label>Senha do dono</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()} />
        {error && <p style={{ color: "red" }}>{error}</p>}
        <button onClick={login}>{status.hasPassword ? "Entrar" : "Criar senha e entrar"}</button>
      </div>
    );
  }

  const menuFiltered = menu.filter(
    (i) => !menuSearch.trim() || i.name.toLowerCase().includes(menuSearch.toLowerCase()) || i.code.toLowerCase().includes(menuSearch.toLowerCase()),
  );

  return (
    <div>
      <div className="row">
        <h2>Área do dono</h2>
        <button className="secondary" onClick={logout}>Sair</button>
      </div>
      {error && <p style={{ color: "red" }}>{error}</p>}

      <section>
        <h3>Resumo do dia</h3>
        {summary && (
          <p>
            Hoje ({summary.day.date}): <strong>{summary.day.orders} pedidos</strong> · total{" "}
            <strong>{formatBRL(summary.day.totalCents)}</strong> · faturamento{" "}
            <strong>{formatBRL(summary.day.revenueCents)}</strong>
            <br />
            <span className="muted">
              Geral: {summary.all.orders} pedidos · {formatBRL(summary.all.totalCents)} · faturamento {formatBRL(summary.all.revenueCents)}
            </span>
          </p>
        )}
      </section>

      <section>
        <h3>Extrato</h3>
        <div className="row" style={{ justifyContent: "flex-start" }}>
          {(["day", "month", "year"] as const).map((g) => (
            <button key={g} className={statementGroup === g ? undefined : "secondary"} onClick={() => setStatementGroup(g)}>
              {g === "day" ? "Por dia" : g === "month" ? "Por mês" : "Por ano"}
            </button>
          ))}
        </div>
        {statement.map((r) => (
          <p key={r.period}>
            {r.period}: {r.orders} pedidos · total {formatBRL(r.totalCents)} · faturamento {formatBRL(r.revenueCents)}
          </p>
        ))}
        {statement.length === 0 && <p className="muted">Sem pedidos neste período.</p>}
      </section>

      <section>
        <h3>Pedidos</h3>
        <label>
          <input type="checkbox" checked={kitchen} onChange={(e) => setKitchen(e.target.checked)} style={{ width: "auto" }} />{" "}
          Modo cozinha — impressão automática ligada (verifica a cada 5s)
        </label>
        {orders.map((o) => (
          <div className="card" key={o.id}>
            <div className="row">
              <strong>Pedido nº {o.number} · {o.customerName}</strong>
              <span className={`badge ${o.status === "PAGO" ? "paid" : ""}`}>{o.status}</span>
            </div>
            <p className="muted">
              {o.fulfillment === "DELIVERY" ? `Delivery — ${o.address ?? ""} ${o.neighborhood ?? ""}` : "Retirada"} ·{" "}
              {formatBRL(o.totalCents)} {o.paymentMethod ? `· ${o.paymentMethod}` : ""} {o.printedAt ? "· impresso" : ""}
            </p>
            <button className="secondary" onClick={() => window.open(`/imprimir/${o.number}`, "_blank")}>
              Imprimir pedido
            </button>
          </div>
        ))}
      </section>

      <section>
        <h3>Cardápio — editar preços e descrições</h3>
        <input placeholder="Buscar por nome ou número…" value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)} />
        {menuFiltered.slice(0, 60).map((item) => (
          <div className="card" key={item.code}>
            <strong>{item.code} — {item.name}</strong>
            <label>Nome</label>
            <input defaultValue={item.name} onBlur={(e) => e.target.value !== item.name && saveMenu(item.code, { name: e.target.value })} />
            <label>Preço (R$)</label>
            <input
              type="number" step="0.5" min="0"
              defaultValue={item.priceCents === null ? "" : (item.priceCents / 100).toFixed(2)}
              placeholder="A confirmar"
              onBlur={(e) => {
                const v = e.target.value === "" ? null : Math.round(parseFloat(e.target.value) * 100);
                if (v !== item.priceCents) saveMenu(item.code, { priceCents: v });
              }}
            />
            <label>
              <input
                type="checkbox" defaultChecked={item.available} style={{ width: "auto" }}
                onChange={(e) => saveMenu(item.code, { available: e.target.checked })}
              />{" "}
              Disponível
            </label>
            {item.needsConfirmation && <p className="muted">Preço a confirmar.</p>}
          </div>
        ))}
        {menuFiltered.length > 60 && <p className="muted">Mostrando 60 de {menuFiltered.length} — refine a busca.</p>}
      </section>

      <section>
        <h3>Impressora da loja</h3>
        <p className="muted">A impressão é feita pelo navegador do aparelho ligado à impressora (USB, Wi-Fi ou Bluetooth). O nome/IP salvos servem para identificar a impressora na rede da loja.</p>
        <label>Nome da impressora</label>
        <input defaultValue={settings?.printerName ?? ""} onBlur={(e) => saveSettings({ printerName: e.target.value || null })} />
        <label>Endereço IP</label>
        <input defaultValue={settings?.printerIp ?? ""} placeholder="Ex.: 192.168.0.50" onBlur={(e) => saveSettings({ printerIp: e.target.value || null })} />
        <label>Porta</label>
        <input type="number" defaultValue={settings?.printerPort ?? 9100} onBlur={(e) => saveSettings({ printerPort: parseInt(e.target.value || "9100", 10) })} />
        <button className="secondary" onClick={() => window.open("/imprimir/teste", "_blank")}>Imprimir teste</button>
      </section>

      <section>
        <h3>Pagamento — Mercado Pago</h3>
        <p>
          Modo atual: <strong>{settings?.paymentMode}</strong> · Token de teste: {settings?.mpTestConnected ? "conectado" : "não conectado"} · Token de produção:{" "}
          {settings?.mpProdConnected ? "conectado" : "não conectado"}
        </p>
        <p className="muted">O Pix só aparece no checkout de produção e com chave Pix cadastrada na conta da loja. No checkout de teste, o Pix não é oferecido.</p>
        <label>Access Token de TESTE</label>
        <input type="password" placeholder="Cole o token de teste" onBlur={(e) => e.target.value && saveSettings({ mpTestToken: e.target.value })} />
        <label>Access Token de PRODUÇÃO</label>
        <input type="password" placeholder="Cole o token de produção" onBlur={(e) => e.target.value && saveSettings({ mpProdToken: e.target.value })} />
        <label>Modo</label>
        <select value={settings?.paymentMode ?? "TESTE"} onChange={(e) => saveSettings({ paymentMode: e.target.value })}>
          <option value="TESTE">Teste</option>
          <option value="PRODUCAO">Produção</option>
        </select>
        <label>Endereço público do aplicativo (para retorno do checkout)</label>
        <input defaultValue={settings?.returnBaseUrl ?? ""} placeholder="https://…" onBlur={(e) => saveSettings({ returnBaseUrl: e.target.value || null })} />
        <label>Taxa de entrega (R$)</label>
        <input
          type="number" step="0.5" min="0"
          defaultValue={settings?.deliveryFeeCents === null || settings?.deliveryFeeCents === undefined ? "" : (settings.deliveryFeeCents / 100).toFixed(2)}
          placeholder="A confirmar no WhatsApp"
          onBlur={(e) => saveSettings({ deliveryFeeCents: e.target.value === "" ? null : Math.round(parseFloat(e.target.value) * 100) })}
        />
      </section>
    </div>
  );

  async function saveMenu(code: string, patch: Record<string, unknown>) {
    const res = await fetch("/api/owner/menu", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, ...patch }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Falha ao salvar o item.");
    setMenu((prev) => prev.map((i) => (i.code === code ? { ...i, ...patch, needsConfirmation: patch.priceCents === null } : i)));
  }
}
