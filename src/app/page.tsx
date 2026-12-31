"use client";
import { useEffect, useMemo, useState } from "react";
import { formatBRL } from "@/lib/menu-data";
import { deliveryFeeCentsForNeighborhood, isDeliveryNeighborhood, ONLY_COROADO_MESSAGE } from "@/lib/orders";
import {
  ITEM_DESCRIPTION,
  ITEM_PHOTO,
  POPULAR_CODES,
} from "@/lib/original-catalog";

/* Port fiel da página do cliente do app original
   (ts-spaces/conceito-de-cafe-pedidos/client/src/App.tsx):
   aviso, hero, "Os mais pedidos", busca + abas, linhas do cardápio
   com foto, painel do pedido, informações e acesso do dono.
   Preços, nomes e disponibilidade vêm do banco (/api/menu); as fotos
   e descrições de exibição vêm do catálogo original (mesmo cardápio).
   Itens sem preço confirmado não exibem descrição nem entram em
   "Os mais pedidos". */

const ADDRESS_LINE = "Rua Paulo Lopes, nº 12, Coroado 2, Manaus/AM";
const CART_KEY = "conceito-pedidos-cart-v1";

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

type TabId =
  | "todos"
  | "tapiocas"
  | "pizza"
  | "paes"
  | "bebidas"
  | "refrigerantes";

const CATEGORY_TABS: { id: TabId; label: string }[] = [
  { id: "todos", label: "Tudo" },
  { id: "tapiocas", label: "Tapiocas" },
  { id: "pizza", label: "Estilo Pizza" },
  { id: "paes", label: "Pães Recheados" },
  { id: "bebidas", label: "Bebidas & Sucos" },
  { id: "refrigerantes", label: "Refris & Água" },
];

const SECTION_TITLES: Record<Exclude<TabId, "todos">, string> = {
  tapiocas: "Tapiocas · nº 01 a 29",
  pizza: "Tapiocas Estilo Pizza · nº 30 a 38",
  paes: "Pães Recheados · nº 40 a 75",
  bebidas: "Bebidas & Sucos",
  refrigerantes: "Refrigerantes & Água",
};

const VOLUME_GROUPS: { match: string; label: string }[] = [
  { match: "300 ml", label: "Copos de 300 ml" },
  { match: "500 ml", label: "Copos de 500 ml" },
  { match: "1 litro", label: "Garrafas de 1 litro" },
];

const HOLIDAY_NOTICE =
  "Fim de ano: hoje 31/12 das 6h às 17h · 01/01 fechado";

function isHolidayNoticePeriod(): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Manaus",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const key = Number(get("year")) * 10000 + Number(get("month")) * 100 + Number(get("day"));
  return key >= 20261223 && key <= 20270101;
}

// Regra da terça vale só a partir de 05/01/2027 (data de Manaus):
// toda terça somente entrega e retirada no balcão, sem atendimento
// presencial, café só no copo sem garrafa. Antes, presencial normal.
function isTuesdayRuleActive(): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Manaus",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const key =
    Number(get("year")) * 10000 + Number(get("month")) * 100 + Number(get("day"));
  return key >= 20270105;
}

function tuesdayRuleNotice(): string {
  const base =
    "A partir de 05/01/2027, toda terça-feira: somente entrega e retirada no balcão — sem atendimento presencial. Café só no copo, sem garrafa.";
  return isTuesdayRuleActive()
    ? base
    : `${base} Até lá, atendimento presencial normal nesta semana.`;
}

function shopStatus(): { open: boolean; label: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Manaus",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const dowMap: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  const dow = dowMap[get("weekday")] ?? 1;
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  // Fim de ano 2026/2027: 24/12: 6h–13h; 31/12: 6h–17h
  // (atualizado pelo RD em 31/12/2026) | 25/12 e 01/01: fechado.
  const dateKey = `${get("year")}-${Number(get("month"))}-${Number(get("day"))}`;
  if (dateKey === "2026-12-25" || dateKey === "2027-1-1") {
    return { open: false, label: "Fechado hoje · fim de ano" };
  }
  if (dateKey === "2026-12-24") {
    return minutes >= 360 && minutes < 780
      ? { open: true, label: "Aberto agora · hoje até às 13h (fim de ano)" }
      : { open: false, label: "Fechado agora · hoje foi até às 13h (fim de ano)" };
  }
  if (dateKey === "2026-12-31") {
    return minutes >= 360 && minutes < 1020
      ? { open: true, label: "Aberto agora · hoje até às 17h (fim de ano)" }
      : { open: false, label: "Fechado agora · hoje foi até às 17h (fim de ano)" };
  }
  // Terça a partir de 05/01/2027: somente entrega e retirada no balcão,
  // sem atendimento presencial. Antes disso (ex.: 29/12/2026), terça é
  // presencial normal. Pedidos no mesmo horário dos outros dias (6h–19h).
  if (dow === 2 && isTuesdayRuleActive()) {
    return minutes >= 360 && minutes < 1140
      ? { open: true, label: "Aberto agora · somente entrega e retirada" }
      : {
          open: false,
          label: "Fechado agora · terça, só entrega e retirada",
        };
  }
  if (dow >= 1 && dow <= 6) {
    return minutes >= 360 && minutes < 1140
      ? { open: true, label: "Aberto agora · até às 19h" }
      : { open: false, label: "Fechado agora · seg a sáb, 6h–19h" };
  }
  if (dow === 0) {
    return minutes >= 360 && minutes < 780
      ? { open: true, label: "Aberto agora · até às 13h" }
      : { open: false, label: "Fechado agora · domingo, 6h–13h" };
  }
  return { open: false, label: "Fechado agora · seg a sáb, 6h–19h" };
}

function displayDescription(item: MenuItem): string | null {
  if (item.description) return item.description;
  if (item.priceCents === null) return null;
  return ITEM_DESCRIPTION[item.code] ?? null;
}

function itemPhoto(item: MenuItem): string {
  return `/${ITEM_PHOTO[item.code] ?? "x-caboquinho.jpg"}`;
}

function isRefri(item: MenuItem): boolean {
  return item.code.startsWith("REF-") || item.code.startsWith("AGUA-");
}

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<TabId>("todos");
  const [cart, setCart] = useState<CartLine[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (l): l is CartLine =>
          !!l &&
          typeof l.code === "string" &&
          typeof l.quantity === "number" &&
          l.quantity > 0,
      );
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [name, setName] = useState("");
  const [fulfillment, setFulfillment] = useState<"DELIVERY" | "RETIRADA">(
    "RETIRADA",
  );
  const [address, setAddress] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [generalNote, setGeneralNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => {
        setCategories(d.categories ?? []);
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* armazenamento indisponível: carrinho segue em memória */
    }
  }, [cart]);

  const status = useMemo(() => shopStatus(), []);
  const allItems = useMemo(
    () => categories.flatMap((c) => c.items),
    [categories],
  );
  const byCode = useMemo(
    () => new Map(allItems.map((i) => [i.code, i])),
    [allItems],
  );
  const subtotal = useMemo(
    () => cart.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0),
    [cart],
  );
  // Taxa por bairro: Coroado R$ 3,00, Ouro Verde R$ 4,00. Servidor soma igual.
  const deliveryFee =
    fulfillment === "DELIVERY"
      ? deliveryFeeCentsForNeighborhood(neighborhood)
      : null;
  const total = subtotal + (deliveryFee ?? 0);
  const cartCount = useMemo(
    () => cart.reduce((s, l) => s + l.quantity, 0),
    [cart],
  );

  const featured = useMemo(
    () =>
      POPULAR_CODES.map((code) => byCode.get(code)).filter(
        (i): i is MenuItem =>
          !!i && i.priceCents !== null && i.available,
      ),
    [byCode],
  );

  const cartQty = (code: string) =>
    cart.find((l) => l.code === code)?.quantity ?? 0;

  function setQty(item: MenuItem, qty: number) {
    if (item.priceCents === null || !item.available) return;
    if (qty <= 0) {
      setCart((prev) => prev.filter((l) => l.code !== item.code));
      return;
    }
    setCart((prev) => {
      const found = prev.find((l) => l.code === item.code);
      if (found) {
        return prev.map((l) =>
          l.code === item.code ? { ...l, quantity: Math.min(50, qty) } : l,
        );
      }
      return [
        ...prev,
        {
          code: item.code,
          name: item.name,
          unitPriceCents: item.priceCents!,
          quantity: 1,
          observation: "",
        },
      ];
    });
  }

  function setNote(code: string, note: string) {
    setCart((prev) =>
      prev.map((l) => (l.code === code ? { ...l, observation: note } : l)),
    );
  }

  async function createOrder() {
    setFormError(null);
    setSubmitError(null);
    if (!name.trim()) {
      setFormError("Me diz seu nome para colocarmos no pedido.");
      return;
    }
    if (fulfillment === "DELIVERY" && !address.trim()) {
      setFormError("Para delivery, preciso do endereço de entrega.");
      return;
    }
    if (fulfillment === "DELIVERY" && !neighborhood.trim()) {
      setFormError("Para delivery, preciso do bairro.");
      return;
    }
    if (fulfillment === "DELIVERY" && !isDeliveryNeighborhood(neighborhood)) {
      setFormError(ONLY_COROADO_MESSAGE);
      return;
    }
    if (cart.length === 0) {
      setFormError("O carrinho está vazio.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          fulfillment,
          address: fulfillment === "DELIVERY" ? address.trim() : undefined,
          neighborhood:
            fulfillment === "DELIVERY" ? neighborhood.trim() : undefined,
          ...(generalNote.trim()
            ? { notes: generalNote.trim() }
            : {}),
          items: cart.map((l) => ({
            code: l.code,
            quantity: l.quantity,
            observation: l.observation.trim() || undefined,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(
          data.error ??
            "Não consegui registrar o pedido agora. Tente de novo em instantes.",
        );
        return;
      }
      window.location.href = `/pedido/${data.order.number}`;
    } catch {
      setSubmitError(
        "Não consegui registrar o pedido agora. Tente de novo em instantes.",
      );
    } finally {
      setLoading(false);
    }
  }

  const q = search.trim().toLowerCase();
  const match = (i: MenuItem) =>
    !q ||
    i.name.toLowerCase().includes(q) ||
    (i.description ?? "").toLowerCase().includes(q) ||
    i.code.toLowerCase().includes(q);

  // Seções na mesma ordem do original. O X-Caboquinho vive na categoria
  // "destaques" do banco, mas no original ele é um pão recheado — por
  // isso ele entra na seção Pães Recheados, e não há seção Destaques.
  const groups = useMemo(() => {
    const bySlug = (slug: string) =>
      categories.find((c) => c.slug === slug)?.items ?? [];
    const paes = [
      ...bySlug("paes"),
      ...bySlug("destaques").filter((i) => i.code === "XCAB"),
    ];
    const bebidas = bySlug("bebidas").filter((i) => !isRefri(i));
    const refris = bySlug("bebidas").filter((i) => isRefri(i));
    const all: { id: Exclude<TabId, "todos">; items: MenuItem[] }[] = [
      { id: "tapiocas", items: bySlug("tapiocas") },
      { id: "pizza", items: bySlug("pizza") },
      { id: "paes", items: paes },
      { id: "bebidas", items: bebidas },
      { id: "refrigerantes", items: refris },
    ];
    return all
      .filter((g) => tab === "todos" || tab === g.id)
      .map((g) => ({ ...g, items: g.items.filter(match) }))
      .filter((g) => g.items.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, tab, q]);

  function scrollToMenu() {
    document.getElementById("cardapio")?.scrollIntoView({ behavior: "smooth" });
  }

  const cartPanel =
    cart.length === 0 ? (
      <div className="cart-empty">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
        <h2>Seu pedido</h2>
        <p>
          Toque em “Adicionar” nos itens do cardápio e eles aparecem aqui,
          com o total somado.
        </p>
      </div>
    ) : (
      <div className="cart-panel">
        <div className="cart-head">
          <h2>Seu pedido</h2>
          <button
            type="button"
            onClick={() => setCart([])}
            className="cart-clear"
            aria-label="Esvaziar o pedido"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
            Limpar
          </button>
        </div>

        <ul className="cart-lines">
          {cart.map((l) => {
            const item = byCode.get(l.code);
            const unavailable = item ? !item.available : false;
            return (
              <li key={l.code}>
                <div className="cart-line-top">
                  <div>
                    <p className="cart-line-name" style={{ margin: 0 }}>
                      {l.name}
                    </p>
                    <p className="cart-line-each" style={{ margin: 0 }}>
                      {formatBRL(l.unitPriceCents)} cada
                    </p>
                    {unavailable && (
                      <p className="cart-line-unavailable" style={{ margin: 0 }}>
                        Indisponível no momento — remova do pedido.
                      </p>
                    )}
                  </div>
                  <div className="cart-line-right">
                    <span className="cart-line-total">
                      {formatBRL(l.unitPriceCents * l.quantity)}
                    </span>
                    {item && (
                      <QtyStepper
                        qty={l.quantity}
                        label={l.name}
                        onDec={() => setQty(item, l.quantity - 1)}
                        onInc={() => setQty(item, l.quantity + 1)}
                      />
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={l.observation}
                  onChange={(e) => setNote(l.code, e.target.value)}
                  placeholder="Observação do item (ex.: sem cebola)"
                  aria-label={`Observação para ${l.name}`}
                  className="cart-note"
                />
              </li>
            );
          })}
        </ul>

        <div className="cart-totals">
          <p className="total-row" style={{ margin: 0 }}>
            <span>Subtotal</span>
            <span>{formatBRL(subtotal)}</span>
          </p>
          {fulfillment === "DELIVERY" && (
            <p className="total-row" style={{ margin: 0 }}>
              <span>Taxa de entrega</span>
              <span>
                {deliveryFee != null
                  ? formatBRL(deliveryFee)
                  : "a confirmar no WhatsApp"}
              </span>
            </p>
          )}
          <p className="grand-row" style={{ margin: 0 }}>
            <span>Total</span>
            <span>{formatBRL(total)}</span>
          </p>
          {fulfillment === "DELIVERY" && deliveryFee == null && (
            <p className="cart-fee-note">
              Total sem a taxa de entrega — ela é confirmada pela loja no
              WhatsApp.
            </p>
          )}
        </div>

        <div
          className="fulfill-grid"
          role="radiogroup"
          aria-label="Como quer receber"
        >
          <button
            type="button"
            role="radio"
            aria-checked={fulfillment === "RETIRADA"}
            onClick={() => setFulfillment("RETIRADA")}
            className={`fulfill-btn${fulfillment === "RETIRADA" ? " selected" : ""}`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
              <path d="M2 7h20" />
            </svg>
            Retirada
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={fulfillment === "DELIVERY"}
            onClick={() => setFulfillment("DELIVERY")}
            className={`fulfill-btn${fulfillment === "DELIVERY" ? " selected" : ""}`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="5.5" cy="17.5" r="3.5" />
              <circle cx="18.5" cy="17.5" r="3.5" />
              <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm-3 11.5V14l-3-3 4-3 2 3h2" />
            </svg>
            Delivery
          </button>
        </div>
        <p className="fulfill-note">
          {fulfillment === "RETIRADA"
            ? `Retirada no balcão: ${ADDRESS_LINE}.`
            : "Entregamos no Coroado (R$ 3,00) e no Ouro Verde (R$ 4,00)." }
        </p>
        <p className="cart-special-note">{tuesdayRuleNotice()}</p>

        <div className="cart-form">
          <div>
            <label htmlFor="order-name">Seu nome</label>
            <input
              id="order-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Maria Silva"
              autoComplete="name"
              className="field-input"
            />
          </div>
          {fulfillment === "DELIVERY" && (
            <>
              <div>
                <label htmlFor="order-address">Endereço de entrega</label>
                <input
                  id="order-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Rua, número e complemento"
                  autoComplete="street-address"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="order-neighborhood">Bairro</label>
                <input
                  id="order-neighborhood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex.: Coroado 2 ou Ouro Verde"
                  className="field-input"
                />
                <p className="cart-fee-note">
                  Coroado: taxa R$ 3,00 · Ouro Verde: taxa R$ 4,00. Outros bairros não atendemos.
                </p>
              </div>
            </>
          )}
          <div>
            <label htmlFor="order-note">
              Observações do pedido{" "}
              <span className="optional">(opcional)</span>
            </label>
            <textarea
              id="order-note"
              value={generalNote}
              onChange={(e) => setGeneralNote(e.target.value)}
              rows={2}
              placeholder="Ex.: ponto de referência, troco para quanto…"
              className="field-input"
            />
          </div>
        </div>

        {formError && (
          <p role="alert" className="form-error">
            {formError}
          </p>
        )}
        {submitError && (
          <p role="alert" className="form-error">
            {submitError}
          </p>
        )}

        <button
          type="button"
          onClick={createOrder}
          disabled={loading || cart.length === 0}
          className="submit-btn"
        >
          {loading ? "Registrando…" : "Confirmar pedido"}
        </button>
        <p className="submit-note">
          Ao confirmar, o pedido fica registrado e você segue para o pagamento
          on-line no Mercado Pago. Com o pagamento confirmado, aparece o
          botão para enviar o pedido no WhatsApp.
        </p>
      </div>
    );

  return (
    <div className="min-h-screen">
      {/* Aviso: regra da terça vale só a partir de 05/01/2027 */}
      {isHolidayNoticePeriod() && (
        <div className="notice-bar">🎄 {HOLIDAY_NOTICE}</div>
      )}
      <div className="notice-bar">{tuesdayRuleNotice()}</div>

      {/* Hero */}
      <header className="hero">
        <img
          src="/x-caboquinho.jpg"
          alt="X-Caboquinho Tradicional do Conceito de Café: pão francês com tucumã, queijo coalho tostado e banana frita"
          className="hero-img"
        />
        <div className="hero-overlay" aria-hidden="true" />
        <div className="hero-inner">
          <p className="hero-eyebrow">Conceito de Café · Coroado, Manaus</p>
          <h1 className="hero-title">O sabor de Manaus começa aqui.</h1>
          <p className="hero-sub">
            Monte seu pedido com as tapiocas, o X-Caboquinho e os sucos
            regionais da casa — e envie tudo pronto pelo WhatsApp.
          </p>
          <div className="hero-actions">
            <button type="button" onClick={scrollToMenu} className="btn-accent">
              Montar meu pedido
            </button>
            <span className="status-pill" role="status">
              <span
                className={`status-dot ${status.open ? "open" : "closed"}`}
                aria-hidden="true"
              />
              {status.label}
            </span>
          </div>
          <p className="hero-address">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {ADDRESS_LINE}
          </p>
        </div>
      </header>

      <main className="shop-main">
        {/* Os mais pedidos */}
        {featured.length > 0 && (
          <section aria-label="Mais pedidos" className="featured-section">
            <div className="featured-head">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
              </svg>
              <h2>Os mais pedidos</h2>
            </div>
            <div className="featured-grid">
              {featured.map((item) => {
                const qty = cartQty(item.code);
                const desc = displayDescription(item);
                return (
                  <article key={item.code} className="featured-card rise-in">
                    <img
                      src={itemPhoto(item)}
                      alt={item.name}
                      loading="lazy"
                      className={item.available === false ? "unavailable" : ""}
                    />
                    <div className="featured-body">
                      <div className="featured-name-row">
                        <h3>{item.name}</h3>
                        <span className="menu-leader" aria-hidden="true" />
                        <span className="featured-price">
                          {item.priceCents === null
                            ? "A confirmar"
                            : formatBRL(item.priceCents)}
                        </span>
                      </div>
                      {desc && <p className="featured-desc">{desc}</p>}
                      <div className="featured-actions">
                        {item.available === false && qty === 0 ? (
                          <span className="badge">
                            Indisponível no momento
                          </span>
                        ) : qty > 0 ? (
                          <QtyStepper
                            qty={qty}
                            label={item.name}
                            onDec={() => setQty(item, qty - 1)}
                            onInc={() => setQty(item, qty + 1)}
                          />
                        ) : (
                          <AddButton
                            onAdd={() => setQty(item, 1)}
                            label={item.name}
                            disabled={
                              item.priceCents === null || !item.available
                            }
                          />
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Cardápio + carrinho */}
        <div className="shop-grid">
          <section aria-label="Cardápio completo" id="cardapio">
            <h2 className="menu-title">Cardápio completo</h2>

            <div className="sticky-bar">
              <label className="search-pill">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar no cardápio… (ex.: tucumã, nº 21)"
                  aria-label="Buscar no cardápio"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Limpar busca"
                    onClick={() => setSearch("")}
                    className="search-clear"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                )}
              </label>
              <div
                className="tabs"
                role="tablist"
                aria-label="Categorias do cardápio"
              >
                {CATEGORY_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`tab${tab === t.id ? " active" : ""}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {groups.length === 0 && (
              <p className="empty-search">
                Nenhum item encontrado para essa busca.
              </p>
            )}

            {groups.map((group) => (
              <div key={group.id} className="menu-section">
                <h3 className="section-title">{SECTION_TITLES[group.id]}</h3>
                {group.id === "pizza" && (
                  <p className="section-note">
                    8 fatias — servem de 3 a 4 pessoas.
                  </p>
                )}
                {group.id === "bebidas" ? (
                  VOLUME_GROUPS.map((vg) => {
                    const items = group.items.filter((i) =>
                      i.name.includes(vg.match),
                    );
                    if (!items.length) return null;
                    return (
                      <div key={vg.label} className="volume-group">
                        <h4 className="volume-title">{vg.label}</h4>
                        <ul className="menu-list">
                          {items.map((item) => (
                            <MenuRow
                              key={item.code}
                              item={item}
                              qty={cartQty(item.code)}
                              onSetQty={setQty}
                            />
                          ))}
                        </ul>
                      </div>
                    );
                  })
                ) : (
                  <ul className="menu-list">
                    {group.items.map((item) => (
                      <MenuRow
                        key={item.code}
                        item={item}
                        qty={cartQty(item.code)}
                        onSetQty={setQty}
                      />
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>

          {/* Carrinho — desktop */}
          <aside aria-label="Seu pedido" className="cart-aside">
            <div className="cart-sticky">{cartPanel}</div>
          </aside>
        </div>

        {/* Informações */}
        <section aria-label="Horários e informações" className="info-section">
          <div className="info-card">
            <h3>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              Horários
            </h3>
            <ul>
              <li>
                <strong>A partir de 05/01/2027, terça-feira:</strong> somente
                entrega e retirada no balcão, sem atendimento presencial.
                Café só no copo, sem garrafa.
                {!isTuesdayRuleActive() &&
                  " Até lá, atendimento presencial normal nesta semana."}
              </li>
              <li>
                <strong>Seg a sábado:</strong> 6h–19h, sem fechar no almoço.
              </li>
              <li>
                <strong>Domingo:</strong> 6h–13h.
              </li>
              {isHolidayNoticePeriod() && (
                <li>
                  <strong>Fim de ano:</strong> hoje 31/12 das 6h às 17h;
                  01/01 fechado.
                </li>
              )}
            </ul>
          </div>
          <div className="info-card">
            <h3>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="5.5" cy="17.5" r="3.5" />
                <circle cx="18.5" cy="17.5" r="3.5" />
                <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm-3 11.5V14l-3-3 4-3 2 3h2" />
              </svg>
              Delivery
            </h3>
            <p>
              Entregamos no Coroado (taxa R$ 3,00) e no Ouro Verde
              (taxa R$ 4,00).
            </p>
          </div>
          <div className="info-card">
            <h3>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
                <path d="M2 7h20" />
              </svg>
              Retirada
            </h3>
            <p>Retire no balcão, sem taxa: {ADDRESS_LINE}.</p>
          </div>
        </section>

        {/* Acesso do dono */}
        <section aria-label="Acesso do dono" className="owner-section">
          <div className="divider">
            <button
              type="button"
              onClick={() => {
                window.location.href = "/dono";
              }}
              className="owner-link"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Área do dono
            </button>
          </div>
        </section>
      </main>

      {/* Barra do carrinho — celular */}
      {cartCount > 0 && !cartOpen && (
        <div className="mobile-bar">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Ver seu pedido com ${cartCount} ${cartCount === 1 ? "item" : "itens"}, total ${formatBRL(total)}`}
          >
            <span className="bar-left">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              Ver pedido · {cartCount} {cartCount === 1 ? "item" : "itens"}
            </span>
            <span className="bar-total">{formatBRL(total)}</span>
          </button>
        </div>
      )}

      {/* Carrinho — folha no celular */}
      {cartOpen && (
        <div className="sheet" role="dialog" aria-label="Seu pedido">
          <div
            className="sheet-backdrop"
            onClick={() => setCartOpen(false)}
          />
          <div className="sheet-panel">
            <div className="sheet-close-row">
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Fechar o pedido"
                className="sheet-close"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            {cartPanel}
          </div>
        </div>
      )}
    </div>
  );
}

function QtyStepper({
  qty,
  onDec,
  onInc,
  label,
}: {
  qty: number;
  onDec: () => void;
  onInc: () => void;
  label: string;
}) {
  return (
    <span className="qty-stepper">
      <button
        type="button"
        aria-label={`Diminuir quantidade de ${label}`}
        onClick={onDec}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M5 12h14" />
        </svg>
      </button>
      <span aria-label={`Quantidade de ${label}: ${qty}`}>{qty}</span>
      <button
        type="button"
        aria-label={`Aumentar quantidade de ${label}`}
        onClick={onInc}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
      </button>
    </span>
  );
}

function AddButton({
  onAdd,
  label,
  disabled,
}: {
  onAdd: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={disabled}
      aria-label={`Adicionar ${label} ao pedido`}
      className="add-btn"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M5 12h14" />
        <path d="M12 5v14" />
      </svg>
      Adicionar
    </button>
  );
}

function MenuRow({
  item,
  qty,
  onSetQty,
}: {
  item: MenuItem;
  qty: number;
  onSetQty: (item: MenuItem, qty: number) => void;
}) {
  const desc = displayDescription(item);
  const popular = POPULAR_CODES.includes(item.code);
  return (
    <li className="menu-row">
      <img
        src={itemPhoto(item)}
        alt=""
        loading="lazy"
        className={`menu-thumb${item.available === false ? " unavailable" : ""}`}
      />
      <div className="menu-row-body">
        <div className="menu-row-head">
          <h4 className="menu-row-name" style={{ margin: 0 }}>
            {item.name}
            {popular && (
              <svg className="flame" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Mais pedido">
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
              </svg>
            )}
          </h4>
          <span className="menu-leader" aria-hidden="true" />
          <span className="menu-row-price">
            {item.priceCents === null
              ? "A confirmar"
              : formatBRL(item.priceCents)}
          </span>
        </div>
        {desc && <p className="menu-row-desc">{desc}</p>}
        {item.needsConfirmation && (
          <span className="badge confirm">Preço a confirmar</span>
        )}
        <div className="menu-row-actions">
          {item.available === false && qty === 0 ? (
            <span className="badge">Indisponível no momento</span>
          ) : qty > 0 ? (
            <QtyStepper
              qty={qty}
              label={item.name}
              onDec={() => onSetQty(item, qty - 1)}
              onInc={() => onSetQty(item, qty + 1)}
            />
          ) : (
            <AddButton
              onAdd={() => onSetQty(item, 1)}
              label={item.name}
              disabled={item.priceCents === null || !item.available}
            />
          )}
        </div>
      </div>
    </li>
  );
}
