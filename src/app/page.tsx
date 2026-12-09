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
  const [tab, setTab] = useState("todos");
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

  const featured = useMemo(
    () => categories.flatMap((c) => c.items).find((i) => i.code === "XCAB") ?? null,
    [categories],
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
  const cartQty = (code: string) => cart.find((l) => l.code === code)?.quantity ?? 0;

  function scrollToMenu() {
    document.getElementById("cardapio")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div>
      {/* Hero com a foto do X-Caboquinho */}
      <section className="hero" aria-label="Conceito de Café">
        <img src="/x-caboquinho.jpg" alt="X-Caboquinho Tradicional do Conceito de Café: pão francês com tucumã, queijo coalho tostado e banana frita" />
        <div className="hero-inner">
          <p className="hero-eyebrow">Conceito de Café · Coroado, Manaus</p>
          <h1>
            O sabor de Manaus <em>começa aqui.</em>
          </h1>
          <p className="hero-sub">
            Monte seu pedido com as tapiocas, o X-Caboquinho e os sucos regionais da casa — e envie tudo pronto pelo WhatsApp.
          </p>
          <button type="button" className="hero-cta" onClick={scrollToMenu}>
            Montar meu pedido
          </button>
          <p className="hero-meta">Ter–Sáb 6h–19h · Dom 6h–13h · WhatsApp (92) 99297-1713</p>
        </div>
        {featured && (
          <div className="hero-feature">
            <small>Destaque da casa</small>
            <h3>X-Caboquinho Tradicional</h3>
            <p>{featured.description ?? "Pão francês com tucumã fresco laminado, queijo coalho tostado e banana pacovã frita. Patrimônio do Amazonas."}</p>
            <div className="row">
              <span className="price" style={{ fontSize: "1.4rem" }}>
                {featured.priceCents === null ? "A confirmar" : formatBRL(featured.priceCents)}
              </span>
              {cartQty(featured.code) > 0 ? (
                <span className="qty-stepper">
                  <button type="button" aria-label="Diminuir quantidade" onClick={() => changeQty(featured.code, -1)}>−</button>
                  <span>{cartQty(featured.code)}</span>
                  <button type="button" aria-label="Aumentar quantidade" onClick={() => changeQty(featured.code, 1)}>+</button>
                </span>
              ) : (
                <button type="button" className="gold" disabled={featured.priceCents === null || !featured.available} onClick={() => add(featured)}>
                  Adicionar
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      <div className="shop-grid">
        <section id="cardapio" aria-label="Cardápio">
          <h2>Cardápio</h2>
          <div className="menu-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Buscar por nome ou número… (ex.: tucumã, nº 21)"
              aria-label="Buscar no cardápio"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="tabs" role="tablist" aria-label="Categorias do cardápio">
            <button type="button" role="tab" aria-selected={tab === "todos"} className={`tab${tab === "todos" ? " active" : ""}`} onClick={() => setTab("todos")}>
              Tudo
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={tab === cat.slug}
                className={`tab${tab === cat.slug ? " active" : ""}`}
                onClick={() => setTab(cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {categories.map((cat) => {
            if (tab !== "todos" && tab !== cat.slug) return null;
            const items = cat.items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q));
            if (items.length === 0) return null;
            return (
              <section className="menu-section" key={cat.slug}>
                <h3>{cat.name}</h3>
                {cat.slug === "pizza" && <p>8 fatias — servem de 3 a 4 pessoas.</p>}
                {items.map((item) => {
                  const qty = cartQty(item.code);
                  return (
                    <div className="menu-row" key={item.code}>
                      <div className="menu-row-body">
                        <div className="menu-row-head">
                          <strong>{item.name}</strong>
                          <span className="menu-leader" aria-hidden="true" />
                          <span className="menu-row-price">{item.priceCents === null ? "A confirmar" : formatBRL(item.priceCents)}</span>
                        </div>
                        {item.description && <div className="menu-row-desc">{item.description}</div>}
                        <div>
                          {!item.available && <span className="badge">Indisponível no momento</span>}
                          {item.needsConfirmation && <span className="badge">Preço a confirmar</span>}
                        </div>
                        <div className="menu-row-actions">
                          {!item.available && qty === 0 ? (
                            <span className="badge">Indisponível no momento</span>
                          ) : qty > 0 ? (
                            <span className="qty-stepper">
                              <button type="button" aria-label={`Diminuir quantidade de ${item.name}`} onClick={() => changeQty(item.code, -1)}>−</button>
                              <span>{qty}</span>
                              <button type="button" aria-label={`Aumentar quantidade de ${item.name}`} onClick={() => changeQty(item.code, 1)}>+</button>
                            </span>
                          ) : (
                            <button type="button" disabled={item.priceCents === null || !item.available} onClick={() => add(item)}>
                              Adicionar
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </section>
            );
          })}
          {categories.length > 0 &&
            categories.every((cat) => cat.items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)).length === 0) && (
              <p className="muted" style={{ textAlign: "center", padding: "32px 0" }}>
                Nenhum item encontrado para essa busca.
              </p>
            )}
        </section>

        <section className="cart-sticky" aria-label="Seu pedido">
          <div className="cart-panel">
            <h2>Seu pedido</h2>
            {cart.length === 0 && <p className="muted">O carrinho está vazio.</p>}
            {cart.map((l) => (
              <div className="cart-line" key={l.code}>
                <div className="row">
                  <strong>
                    {l.quantity}x {l.name}
                  </strong>
                  <span className="price">{formatBRL(l.unitPriceCents * l.quantity)}</span>
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  <span className="qty-stepper">
                    <button type="button" aria-label="Diminuir quantidade" onClick={() => changeQty(l.code, -1)}>−</button>
                    <span>{l.quantity}</span>
                    <button type="button" aria-label="Aumentar quantidade" onClick={() => changeQty(l.code, 1)}>+</button>
                  </span>
                  <input
                    placeholder="Observação (ex.: sem banana)"
                    value={l.observation}
                    onChange={(e) => setCart((prev) => prev.map((x) => (x.code === l.code ? { ...x, observation: e.target.value } : x)))}
                    style={{ margin: 0 }}
                  />
                </div>
              </div>
            ))}
            <div className="cart-total">
              <strong>Total dos itens</strong>
              <span className="price">{formatBRL(total)}</span>
            </div>
            <p className="muted">(a taxa de entrega é confirmada no WhatsApp, se houver)</p>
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
            <button className="cart-submit" disabled={loading || cart.length === 0} onClick={createOrder}>
              {loading ? "Criando pedido…" : "Confirmar pedido e ir para o pagamento"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
