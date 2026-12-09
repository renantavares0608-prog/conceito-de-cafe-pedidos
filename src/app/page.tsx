"use client";
import { useEffect, useMemo, useState } from "react";
import { formatBRL } from "@/lib/menu-data";

interface MenuItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priceCents: number | null;
  needsConfirmation: boolean;
  available: boolean;
}
interface Category {
  slug: string;
  name: string;
  items: MenuItem[];
}
interface CartLine {
  code: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  observation: string;
}

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [name, setName] = useState("");
  const [fulfillment, setFulfillment] = useState<"DELIVERY" | "RETIRADA">("DELIVERY");
  const [address, setAddress] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories ?? []));
  }, []);

  const total = useMemo(
    () => cart.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0),
    [cart],
  );

  function add(item: MenuItem) {
    if (item.priceCents === null || !item.available) return;
    setCart((prev) => {
      const found = prev.find((l) => l.code === item.code);
      if (found) return prev.map((l) => (l.code === item.code ? { ...l, quantity: l.quantity + 1 } : l));
      return [...prev, { code: item.code, name: item.name, unitPriceCents: item.priceCents!, quantity: 1, observation: "" }];
    });
  }

  function changeQty(code: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) => (l.code === code ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0),
    );
  }

  async function createOrder() {
    setError("");
    if (!name.trim()) return setError("Informe seu nome.");
    if (cart.length === 0) return setError("O carrinho está vazio.");
    setLoading(true);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: name,
        fulfillment,
        address: fulfillment === "DELIVERY" ? address : undefined,
        neighborhood: fulfillment === "DELIVERY" ? neighborhood : undefined,
        items: cart.map((l) => ({ code: l.code, quantity: l.quantity, observation: l.observation || undefined })),
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error ?? "Não foi possível criar o pedido.");
    window.location.href = `/pedido/${data.order.number}`;
  }

  const q = search.trim().toLowerCase();

  return (
    <div>
      <section>
        <h2>Cardápio</h2>
        <input placeholder="Buscar por nome ou número…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {categories.map((cat) => {
          const items = cat.items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q));
          if (items.length === 0) return null;
          return (
            <section key={cat.slug}>
              <h3>{cat.name}</h3>
              {items.map((item) => (
                <div className="card" key={item.code}>
                  <div className="row">
                    <div>
                      <strong>{item.name}</strong>
                      {item.description && <div className="muted">{item.description}</div>}
                      {!item.available && <span className="badge">Indisponível no momento</span>}
                      {item.needsConfirmation && <span className="badge">Preço a confirmar</span>}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="price">{item.priceCents === null ? "A confirmar" : formatBRL(item.priceCents)}</div>
                      <button disabled={item.priceCents === null || !item.available} onClick={() => add(item)}>
                        Adicionar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </section>

      <section>
        <h2>Seu pedido</h2>
        {cart.length === 0 && <p className="muted">O carrinho está vazio.</p>}
        {cart.map((l) => (
          <div className="card" key={l.code}>
            <div className="row">
              <strong>
                {l.quantity}x {l.name}
              </strong>
              <span className="price">{formatBRL(l.unitPriceCents * l.quantity)}</span>
            </div>
            <div className="row">
              <button className="secondary" onClick={() => changeQty(l.code, -1)}>−</button>
              <button className="secondary" onClick={() => changeQty(l.code, 1)}>+</button>
              <input
                placeholder="Observação (ex.: sem banana)"
                value={l.observation}
                onChange={(e) => setCart((prev) => prev.map((x) => (x.code === l.code ? { ...x, observation: e.target.value } : x)))}
              />
            </div>
          </div>
        ))}
        <p>
          <strong>Total dos itens: {formatBRL(total)}</strong>{" "}
          <span className="muted">(a taxa de entrega é confirmada no WhatsApp, se houver)</span>
        </p>
        <label>Seu nome</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Maria" />
        <label>Como quer receber?</label>
        <select value={fulfillment} onChange={(e) => setFulfillment(e.target.value as "DELIVERY" | "RETIRADA")}>
          <option value="DELIVERY">Delivery (Coroado e bairros próximos)</option>
          <option value="RETIRADA">Retirada no local — Rua Paulo Lopes, nº 12, Coroado 2</option>
        </select>
        {fulfillment === "DELIVERY" && (
          <>
            <label>Endereço</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rua, número" />
            <label>Bairro</label>
            <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Ex.: Coroado 2" />
          </>
        )}
        {error && <p style={{ color: "red" }}>{error}</p>}
        <button disabled={loading || cart.length === 0} onClick={createOrder}>
          {loading ? "Criando pedido…" : "Confirmar pedido e ir para o pagamento"}
        </button>
      </section>
    </div>
  );
}
