// Área do dono — port fiel do OwnerArea do app original
// (ts-spaces/conceito-de-cafe-pedidos/client/src/App.tsx): mesma ordem
// de seções, mesmos textos, mesmos botões. Só o visual foi portado;
// as chamadas de API, a autenticação e as regras continuam as do
// portátil (cookie de sessão do dono, 12h).
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatBRL } from "@/lib/menu-data";
import { PrintReceiptOverlay, PrintTestReceiptOverlay, type ReceiptOrderData } from "@/components/receipt";

interface Settings {
  paymentMode: string;
  mpTestConnected: boolean;
  mpProdConnected: boolean;
  printFeedTokenConnected: boolean;
  returnBaseUrl: string | null;
  deliveryFeeCents: number | null;
  printerName: string | null;
  printerIp: string | null;
  printerPort: number;
}
interface OrderItem { id: string; name: string; quantity: number; unitPriceCents: number; observation: string | null }
interface Order {
  id: string; number: number; customerName: string; fulfillment: string;
  address: string | null; neighborhood: string | null; notes: string | null;
  totalCents: number; status: string; paymentMethod: string | null; paidAt: string | null;
  printedAt: string | null; createdAt: string; items: OrderItem[];
}
interface MenuItem {
  code: string; name: string; description: string | null;
  priceCents: number | null; available: boolean; needsConfirmation: boolean;
}
interface MenuCategory { slug: string; name: string; items: MenuItem[] }

const GROUP_TITLES: Record<string, string> = {
  tapiocas: "Tapiocas · nº 01 a 29",
  pizza: "Tapiocas Estilo Pizza · nº 30 a 38",
  paes: "Pães Recheados · nº 40 a 75",
  bebidas: "Bebidas & Sucos",
  refrigerantes: "Refrigerantes & Água",
  destaques: "Destaques",
};
const GROUP_ORDER = ["tapiocas", "pizza", "paes", "bebidas", "refrigerantes", "destaques"];

function orderDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Manaus",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function orderTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    timeZone: "America/Manaus",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Rótulo do período do extrato, como no original: dia → "sex, 9 de
 *  dez de 2026"; mês → "dezembro de 2026"; ano → "2026". */
function statementLabel(period: string, group: string): string {
  if (group === "year") return period;
  const [y, m, d] = period.split("-").map(Number);
  const date = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  if (group === "month") {
    return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" }).format(date);
  }
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function dayLabel(key: string): string {
  return statementLabel(key, "day");
}

function PaymentBadge({ status }: { status: string }) {
  if (status === "PAGO") return <span className="pay-badge paid">Pago</span>;
  if (status === "PENDENTE") return <span className="pay-badge pending">Pagamento pendente</span>;
  if (status === "RECUSADO") return <span className="pay-badge refused">Pagamento recusado</span>;
  return <span className="pay-badge waiting">Aguardando pagamento</span>;
}

function parsePrice(text: string): number | null | undefined {
  // "" = a confirmar (null); texto inválido = undefined (erro).
  if (!text.trim()) return null;
  const cleaned = text.replace(/[^\d,.-]/g, "").replace(".", "").replace(",", ".");
  const value = Number(cleaned);
  if (Number.isNaN(value) || value <= 0) return undefined;
  return Math.round(value * 100);
}

function toReceipt(o: Order): ReceiptOrderData {
  return {
    number: o.number,
    createdAt: o.createdAt,
    customerName: o.customerName,
    fulfillment: o.fulfillment,
    address: o.address,
    neighborhood: o.neighborhood,
    notes: o.notes,
    items: o.items,
    totalCents: o.totalCents,
    paymentMethod: o.paymentMethod,
    status: o.status,
  };
}

/* ---------------- Ícones (traço simples, como os do original) ---------------- */
function LockIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
function PrinterIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9V2h12v7" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" />
    </svg>
  );
}
function SearchIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
function XIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
function CheckIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
function ShieldIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
function LogOutIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

/* ---------------- Editor de item do cardápio ---------------- */
function MenuItemEditor({
  item,
  onSaved,
  onError,
}: {
  item: MenuItem;
  onSaved: (code: string, patch: Partial<MenuItem>) => void;
  onError: (msg: string) => void;
}) {
  const [name, setName] = useState(item.name);
  const [description, setDescription] = useState(item.description ?? "");
  const [price, setPrice] = useState(() =>
    item.priceCents === null ? "" : (item.priceCents / 100).toFixed(2).replace(".", ","),
  );
  const [available, setAvailable] = useState(item.available);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaved(false);
    if (!name.trim()) {
      setError("O nome do item não pode ficar vazio.");
      return;
    }
    const value = parsePrice(price);
    if (value === undefined) {
      setError("Digite um preço válido, ex.: 12,00.");
      return;
    }
    setError(null);
    setSaving(true);
    const res = await fetch("/api/owner/menu", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: item.code,
        name: name.trim(),
        description: description.trim() || null,
        priceCents: value,
        available,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      const msg = data.error ?? "Não consegui salvar agora. Tente de novo.";
      setError(msg);
      onError(msg);
      return;
    }
    setSaved(true);
    onSaved(item.code, {
      name: name.trim(),
      description: description.trim() || null,
      priceCents: value,
      available,
      needsConfirmation: value === null,
    });
  }

  const inputCls = "field-input";
  return (
    <div className="menu-editor">
      <div className="editor-head">
        <p>
          {item.name}
          {item.needsConfirmation && item.priceCents === null && (
            <span className="edited-badge">Preço a confirmar</span>
          )}
        </p>
        <label className="editor-available">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => {
              setAvailable(e.target.checked);
              setSaved(false);
            }}
            aria-label={`Disponível para venda: ${item.name}`}
          />
          Disponível
        </label>
      </div>
      <div className="editor-grid">
        <div>
          <label htmlFor={`menu-name-${item.code}`} className="field-label-sm">
            Nome
          </label>
          <input
            id={`menu-name-${item.code}`}
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor={`menu-desc-${item.code}`} className="field-label-sm">
            Descrição
          </label>
          <textarea
            id={`menu-desc-${item.code}`}
            rows={2}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setSaved(false);
            }}
            className={inputCls}
          />
        </div>
        <div className="editor-price-row">
          <div>
            <label htmlFor={`menu-price-${item.code}`} className="field-label-sm">
              Preço (R$)
            </label>
            <input
              id={`menu-price-${item.code}`}
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                setSaved(false);
              }}
              placeholder="Ex.: 12,00"
              className={`${inputCls} input-narrow`}
            />
          </div>
          <button type="button" onClick={submit} disabled={saving} className="btn-pill">
            {saving ? "Salvando…" : "Salvar item"}
          </button>
          {saved && <span className="saved-msg">Salvo — já vale para os clientes.</span>}
        </div>
        {error && (
          <p role="alert" className="error-msg">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------------- Modo cozinha (tela cheia) ---------------- */
function KitchenScreen({ onClose }: { onClose: () => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pending, setPending] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [auto, setAuto] = useState(true);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);
  const seenPaidRef = useRef<Set<number> | null>(null);
  const queueRef = useRef<Order[]>([]);
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const printOrderRef = useRef<Order | null>(null);
  printOrderRef.current = printOrder;

  const markPrinted = useCallback(async (order: Order) => {
    await fetch("/api/owner/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id, printed: true }),
    });
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, printedAt: new Date().toISOString() } : o)),
    );
  }, []);

  const pumpQueue = useCallback(() => {
    if (printOrderRef.current) return;
    const next = queueRef.current.shift();
    if (next) setPrintOrder(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function poll(first: boolean) {
      setFetching(true);
      try {
        const res = await fetch("/api/owner/orders").then((r) => r.json());
        if (cancelled || !res.orders) return;
        const list = res.orders as Order[];
        setOrders(list);
        setLoadError(false);
        const paid = list.filter((o) => o.status === "PAGO");
        if (seenPaidRef.current === null) {
          // Primeira leitura = base: o que já estava pago entra nas
          // listas sem imprimir em massa.
          seenPaidRef.current = new Set(paid.map((o) => o.number));
          return;
        }
        const seen = seenPaidRef.current;
        const fresh = paid.filter((o) => !seen.has(o.number));
        if (!fresh.length) return;
        for (const o of fresh) seen.add(o.number);
        if (autoRef.current) {
          // A lista vem do mais novo para o mais antigo — inverte para
          // imprimir na ordem em que os pedidos chegaram.
          queueRef.current.push(...[...fresh].reverse());
          pumpQueue();
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) {
          setFetching(false);
          if (first) setPending(false);
        }
      }
    }
    void poll(true);
    const t = setInterval(() => void poll(false), 5000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [pumpQueue]);

  useEffect(() => {
    if (!printOrder) pumpQueue();
  }, [printOrder, pumpQueue]);

  const paidOrders = orders.filter((o) => o.status === "PAGO");
  const pendingList = paidOrders.filter((o) => !o.printedAt);
  const printedList = paidOrders.filter((o) => o.printedAt);

  const orderLine = (o: Order, action: React.ReactNode) => (
    <li key={o.id}>
      <div className="line-top">
        <p className="order-name">
          Pedido nº {o.number} · {o.customerName}
        </p>
        <p className="order-meta">
          {orderDateTime(o.createdAt)} · {o.fulfillment === "DELIVERY" ? "Delivery" : "Retirada"} ·{" "}
          <strong>{formatBRL(o.totalCents)}</strong>
        </p>
      </div>
      <p className="order-items">{o.items.map((it) => `${it.quantity}x ${it.name}`).join(" · ")}</p>
      <div className="line-actions">{action}</div>
    </li>
  );

  return (
    <div className="min-h-screen">
      <main className="kitchen-main">
        <button type="button" onClick={onClose} className="back-link">
          ← Voltar à área do dono
        </button>
        <h1 className="owner-title">
          <PrinterIcon size={26} />
          Modo cozinha
        </h1>
        <p className="owner-sub">
          Deixe esta tela aberta no aparelho da loja. Ela confere os
          pedidos a cada poucos segundos e, quando um pedido é pago e
          confirmado, abre o cupom de 80mm e manda imprimir na hora — sem
          você precisar tocar em nada.
        </p>

        <div className="switch-card">
          <div>
            <h2>Impressão automática</h2>
            <p className="owner-desc">
              {auto
                ? "Ligada: pedido pago novo abre o cupom e imprime sozinho, uma única vez."
                : "Desligada: pedidos pagos novos só entram na lista de pendentes, para imprimir na mão."}
            </p>
            <p className="switch-status" role="status">
              <span className={`status-dot ${fetching ? "amber" : "green"}`} />
              {fetching ? "Conferindo pedidos…" : "Conferindo novos pedidos a cada 5 segundos"}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={auto}
            aria-label="Impressão automática"
            onClick={() => setAuto((v) => !v)}
            className={`switch-btn ${auto ? "on" : "off"}`}
          >
            {auto ? "Ligada" : "Desligada"}
          </button>
        </div>

        <p className="alert-amber">
          <ShieldIcon size={16} />
          <span>
            Atenção: o navegador pode pedir confirmação na janela de
            impressão a cada cupom — é só confirmar para o cupom sair. A
            impressão totalmente silenciosa, sem essa janela, depende de o
            navegador estar em modo quiosque (kiosk), com a impressora
            térmica definida como padrão.
          </span>
        </p>

        <section aria-label="Pedidos pagos aguardando impressão" className="owner-card" style={{ marginTop: 24 }}>
          <h2>Aguardando impressão ({pendingList.length})</h2>
          {pending && <p className="owner-desc">Carregando pedidos…</p>}
          {loadError && (
            <p role="alert" className="error-msg">
              Não consegui conferir os pedidos agora — a tela tenta de
              novo em alguns segundos.
            </p>
          )}
          {!pending && pendingList.length === 0 && (
            <p className="owner-desc">Nenhum pedido pago esperando impressão.</p>
          )}
          <ul className="owner-list">
            {pendingList.map((o) =>
              orderLine(
                o,
                <button type="button" onClick={() => setPrintOrder(o)} className="btn-pill">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <PrinterIcon size={15} /> Imprimir pedido
                  </span>
                </button>,
              ),
            )}
          </ul>
        </section>

        <section aria-label="Pedidos já impressos" className="owner-card" style={{ marginTop: 16 }}>
          <h2>Já impressos ({printedList.length})</h2>
          {!pending && printedList.length === 0 && (
            <p className="owner-desc">Nenhum pedido impresso ainda.</p>
          )}
          <ul className="owner-list">
            {printedList.map((o) =>
              orderLine(
                o,
                <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
                  <span className="printed-check">
                    <CheckIcon size={15} />
                    Impresso{o.printedAt ? ` às ${orderTime(o.printedAt)}` : ""}
                  </span>
                  <button type="button" onClick={() => setPrintOrder(o)} className="btn-pill-outline">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <PrinterIcon size={14} /> Imprimir de novo
                    </span>
                  </button>
                </span>,
              ),
            )}
          </ul>
        </section>
      </main>

      {printOrder && (
        <PrintReceiptOverlay
          order={toReceipt(printOrder)}
          onClose={() => setPrintOrder(null)}
          onPrint={(o) => {
            const full = orders.find((x) => x.number === o.number);
            if (full) void markPrinted(full);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- Área do dono ---------------- */
export default function OwnerPage() {
  const [status, setStatus] = useState<{ authenticated: boolean; hasPassword: boolean } | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [summary, setSummary] = useState<{
    day: { orders: number; totalCents: number; revenueCents: number; paidCount: number; date: string };
    all: { orders: number; totalCents: number; revenueCents: number };
  } | null>(null);
  const [statementGroup, setStatementGroup] = useState<"day" | "month" | "year">("day");
  const [statement, setStatement] = useState<
    { period: string; orders: number; totalCents: number; revenueCents: number; paidCount: number }[]
  >([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [kitchenOpen, setKitchenOpen] = useState(false);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  // Configurações editáveis (rascunhos, como no original).
  const [feeDraft, setFeeDraft] = useState("");
  const [feeSaved, setFeeSaved] = useState(false);
  const [feeError, setFeeError] = useState<string | null>(null);
  const [printerName, setPrinterName] = useState("");
  const [printerIp, setPrinterIp] = useState("");
  const [printerPort, setPrinterPort] = useState("9100");
  const [printerSaved, setPrinterSaved] = useState(false);
  const [printerError, setPrinterError] = useState<string | null>(null);
  const [testOpen, setTestOpen] = useState(false);
  const [testToken, setTestToken] = useState("");
  const [prodToken, setProdToken] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [paySaved, setPaySaved] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [modeError, setModeError] = useState<string | null>(null);
  const [mpTest, setMpTest] = useState<{ ok: boolean; httpStatus: number | null; reason: string } | null>(null);
  const [mpTesting, setMpTesting] = useState(false);
  const [feedToken, setFeedToken] = useState("");
  const [feedSaved, setFeedSaved] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [s, sum, st, ord, m] = await Promise.all([
      fetch("/api/owner/settings").then((r) => r.json()),
      fetch("/api/owner/summary").then((r) => r.json()),
      fetch(`/api/owner/statement?group=${statementGroup}`).then((r) => r.json()),
      fetch("/api/owner/orders").then((r) => r.json()),
      fetch("/api/menu").then((r) => r.json()),
    ]);
    if (s.settings) {
      setSettings(s.settings);
      setPrinterName(s.settings.printerName ?? "");
      setPrinterIp(s.settings.printerIp ?? "");
      setPrinterPort(String(s.settings.printerPort ?? 9100));
      setBaseUrl(s.settings.returnBaseUrl ?? "");
    }
    if (sum.day) setSummary(sum);
    if (st.rows) setStatement(st.rows);
    if (ord.orders) setOrders(ord.orders);
    if (m.categories) setCategories(m.categories);
  }, [statementGroup]);

  useEffect(() => {
    fetch("/api/owner/status")
      .then((r) => r.json())
      .then((d) => {
        setStatus(d);
        if (d.authenticated) loadAll();
      })
      .catch(() => setStatusError(true));
  }, [loadAll]);

  async function saveSettings(patch: Record<string, unknown>) {
    const res = await fetch("/api/owner/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false as const, error: data.error ?? "Falha ao salvar." };
    if (data.settings) {
      setSettings(data.settings);
      setPrinterName(data.settings.printerName ?? "");
      setPrinterIp(data.settings.printerIp ?? "");
      setPrinterPort(String(data.settings.printerPort ?? 9100));
      setBaseUrl(data.settings.returnBaseUrl ?? "");
    }
    return { ok: true as const };
  }

  async function markPrinted(order: Order) {
    await fetch("/api/owner/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id, printed: true }),
    });
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, printedAt: new Date().toISOString() } : o)),
    );
  }

  async function login() {
    setError("");
    if (!status) return;
    if (!status.hasPassword) {
      if (password.length < 6) {
        setError("A senha precisa ter pelo menos 6 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setError("A confirmação não bate com a senha. Confira e tente de novo.");
        return;
      }
    } else if (!password) {
      setError("Digite a senha do dono.");
      return;
    }
    const res = await fetch("/api/owner/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? "Não consegui entrar agora. Tente de novo em instantes.");
    setStatus({ authenticated: true, hasPassword: true });
    setPassword("");
    setConfirmPassword("");
    loadAll();
  }

  async function logout() {
    await fetch("/api/owner/login", { method: "DELETE" });
    window.location.reload();
  }

  /* Modo cozinha: tela cheia de impressão automática, só com a sessão
     do dono confirmada pelo servidor. */
  if (status?.authenticated && kitchenOpen) {
    return <KitchenScreen onClose={() => setKitchenOpen(false)} />;
  }

  const q = menuSearch.trim().toLowerCase();
  const groups = GROUP_ORDER.map((slug) => {
    const cat = categories.find((c) => c.slug === slug);
    if (!cat) return null;
    const items = cat.items.filter(
      (i) =>
        !q ||
        i.name.toLowerCase().includes(q) ||
        (i.description ?? "").toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q),
    );
    if (!items.length) return null;
    return { slug, title: GROUP_TITLES[slug] ?? cat.name, items };
  }).filter((g): g is { slug: string; title: string; items: MenuItem[] } => g !== null);

  const paymentMode = settings?.paymentMode === "PRODUCAO" ? "producao" : "teste";

  async function switchMode(mode: "teste" | "producao") {
    if (mode === paymentMode) return;
    setPaySaved(false);
    setModeError(null);
    if (mode === "producao" && !settings?.mpProdConnected && !prodToken.trim()) {
      setModeError(
        "Conecte o Access Token de produção no campo abaixo e toque em “Salvar configuração” — só depois ative a produção.",
      );
      return;
    }
    const r = await saveSettings({
      paymentMode: mode === "producao" ? "PRODUCAO" : "TESTE",
      ...(mode === "producao" && prodToken.trim() ? { mpProdToken: prodToken.trim() } : {}),
    });
    if (!r.ok) setModeError(r.error);
    else {
      setPaySaved(true);
      setProdToken("");
    }
  }

  /* Teste de conexão com o Mercado Pago: valida o token guardado sem
     expor o token nem dados da conta — só um código simples e o HTTP. */
  async function testMpConnection() {
    setMpTesting(true);
    setMpTest(null);
    try {
      const res = await fetch("/api/owner/mp-test");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMpTest({ ok: false, httpStatus: res.status, reason: "outro" });
      } else {
        setMpTest({
          ok: Boolean(data.ok),
          httpStatus: typeof data.httpStatus === "number" ? data.httpStatus : null,
          reason: typeof data.reason === "string" ? data.reason : "outro",
        });
      }
    } catch {
      setMpTest({ ok: false, httpStatus: null, reason: "erro_rede" });
    } finally {
      setMpTesting(false);
    }
  }

  function mpTestMessage(): string | null {
    if (!mpTest) return null;
    switch (mpTest.reason) {
      case "ok":
        return "Conexão OK: o token é válido.";
      case "token_invalido":
        return "O token guardado foi recusado pelo Mercado Pago. Cole novamente o Access Token de produção.";
      case "conta_bloqueada":
        return "O Mercado Pago recusou a conta (bloqueio). Fale com o suporte do Mercado Pago.";
      case "sem_token":
        return "Nenhum token configurado.";
      default:
        return "Não consegui falar com o Mercado Pago agora. Tente de novo.";
    }
  }

  async function savePayment() {
    setPaySaved(false);
    setPayError(null);
    setModeError(null);
    const r = await saveSettings({
      ...(testToken.trim() ? { mpTestToken: testToken.trim() } : {}),
      ...(prodToken.trim() ? { mpProdToken: prodToken.trim() } : {}),
      returnBaseUrl: baseUrl.trim() ? baseUrl.trim() : null,
    });
    if (!r.ok) return setPayError(r.error);
    setPaySaved(true);
    setTestToken("");
    setProdToken("");
  }

  /* Token do feed de impressão (ponte do PC da loja): gerado aqui mesmo,
     no navegador do dono, e guardado só no servidor — nunca aparece de
     volta na tela depois de salvo. */
  function generateFeedToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    setFeedToken(Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""));
    setFeedSaved(false);
    setFeedError(null);
  }

  async function saveFeedToken() {
    setFeedSaved(false);
    setFeedError(null);
    if (!feedToken.trim()) {
      setFeedError("Toque em “Gerar token” para criar um token novo.");
      return;
    }
    const r = await saveSettings({ printFeedToken: feedToken.trim() });
    if (!r.ok) return setFeedError(r.error);
    setFeedSaved(true);
    setFeedToken("");
  }

  async function saveFee(value: number | null) {
    setFeeSaved(false);
    setFeeError(null);
    const r = await saveSettings({ deliveryFeeCents: value });
    if (!r.ok) return setFeeError(r.error);
    setFeeSaved(true);
  }

  function saveFeeDraft() {
    const cleaned = feeDraft.replace(/[^\d,.-]/g, "").replace(".", "").replace(",", ".");
    const value = Number(cleaned);
    if (!feeDraft.trim() || Number.isNaN(value) || value < 0) {
      setFeeError("Digite um valor válido, ex.: 7,00.");
      return;
    }
    void saveFee(Math.round(value * 100));
  }

  function savePrinter() {
    const ip = printerIp.trim();
    if (ip && !/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
      setPrinterError("Endereço IP inválido — use o formato 192.168.0.100.");
      return;
    }
    if (ip && !ip.split(".").every((o) => Number(o) >= 0 && Number(o) <= 255)) {
      setPrinterError("Endereço IP inválido — use o formato 192.168.0.100.");
      return;
    }
    const portText = printerPort.trim();
    const port = portText === "" ? null : Number(portText);
    if (port !== null && (!Number.isInteger(port) || port < 1 || port > 65535)) {
      setPrinterError("Porta inválida — use um número entre 1 e 65535 (o padrão é 9100).");
      return;
    }
    setPrinterSaved(false);
    setPrinterError(null);
    void saveSettings({
      printerName: printerName.trim() ? printerName.trim() : null,
      printerIp: ip ? ip : null,
      printerPort: port ?? 9100,
    }).then((r) => {
      if (!r.ok) setPrinterError(r.error);
      else setPrinterSaved(true);
    });
  }

  return (
    <div className="min-h-screen">
      <main className="owner-main">
        <a href="/" className="back-link">
          ← Voltar à loja
        </a>
        <h1 className="owner-title">
          <LockIcon size={26} />
          Área do dono
        </h1>
        <p className="owner-sub">
          Aqui você vê o resumo da loja (pedidos, total e faturamento
          do dia), acompanha os pedidos, imprime os pedidos pagos e
          ajusta a loja: cardápio, impressora, taxa de entrega e
          pagamento no Mercado Pago. Nada disso aparece na página dos
          clientes e só abre com a sua senha, confirmada no servidor.
        </p>

        {!status && !statusError && <p className="owner-sub">Verificando…</p>}
        {statusError && (
          <p role="alert" className="error-msg">
            Não consegui verificar o acesso agora. Recarregue a página e
            tente de novo.
          </p>
        )}

        {status && !status.authenticated && (
          <form
            className="owner-card"
            style={{ marginTop: 24 }}
            onSubmit={(e) => {
              e.preventDefault();
              void login();
            }}
          >
            <h2>{status.hasPassword ? "Entrar" : "Criar a senha do dono"}</h2>
            <p className="owner-desc">
              {status.hasPassword
                ? "Digite a senha do dono para abrir as configurações. A sessão vale por 12 horas neste aparelho."
                : "É o primeiro acesso: crie agora a senha que vai proteger as configurações da loja. Ela fica guardada no servidor de forma protegida (hash) e nunca aparece de volta na tela — guarde bem, porque sem ela não dá para entrar nem trocar as configurações."}
            </p>
            <div style={{ marginTop: 16 }}>
              <label htmlFor="owner-password" className="field-label">
                {status.hasPassword ? "Senha do dono" : "Nova senha do dono"}
              </label>
              <input
                id="owner-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={status.hasPassword ? "current-password" : "new-password"}
                className="field-input"
              />
            </div>
            {!status.hasPassword && (
              <div>
                <label htmlFor="owner-password-confirm" className="field-label">
                  Repita a senha
                </label>
                <input
                  id="owner-password-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="field-input"
                />
              </div>
            )}
            {error && (
              <p role="alert" className="error-msg">
                {error}
              </p>
            )}
            <button type="submit" className="btn-pill btn-full" style={{ marginTop: 16 }}>
              {status.hasPassword ? "Entrar" : "Criar senha e entrar"}
            </button>
          </form>
        )}

        {status?.authenticated && (
          <>
            <div className="owner-stack">
              {/* Resumo do dia */}
              <section aria-label="Resumo do dia" className="owner-card">
                <h2>Resumo do dia</h2>
                <p className="owner-desc">
                  Os números são só de hoje e começam do zero a cada novo dia. O
                  histórico completo fica no Extrato, logo abaixo.
                </p>
                {!summary && <p className="owner-desc">Carregando o resumo…</p>}
                {summary && (
                  <>
                    <dl className="stat-grid">
                      <div className="stat-box">
                        <dt>Pedidos de hoje</dt>
                        <dd>{summary.day.orders}</dd>
                      </div>
                      <div className="stat-box">
                        <dt>Total dos pedidos de hoje</dt>
                        <dd>{formatBRL(summary.day.totalCents)}</dd>
                      </div>
                    </dl>
                    <div className="revenue-card">
                      <p className="revenue-label">
                        Faturamento de hoje · {dayLabel(summary.day.date)}
                      </p>
                      <p className="revenue-value">{formatBRL(summary.day.revenueCents)}</p>
                      <p className="revenue-sub">
                        {summary.day.paidCount === 0
                          ? "Nenhum pedido pago hoje ainda."
                          : `${summary.day.paidCount} ${summary.day.paidCount === 1 ? "pedido pago" : "pedidos pagos"} hoje.`}
                      </p>
                    </div>
                  </>
                )}
              </section>

              {/* Extrato */}
              <section aria-label="Extrato" className="owner-card">
                <h2>Extrato</h2>
                <p className="owner-desc">
                  O histórico da loja: quantos pedidos foram feitos e quanto
                  faturou em cada dia, mês ou ano.
                </p>
                <div role="tablist" aria-label="Período do extrato" className="pill-tabs">
                  {(
                    [
                      ["day", "Por dia"],
                      ["month", "Por mês"],
                      ["year", "Por ano"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={statementGroup === value}
                      onClick={() => setStatementGroup(value)}
                      className={`pill-tab ${statementGroup === value ? "active" : ""}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {statement.length === 0 && (
                  <p className="owner-desc">Nenhum pedido registrado ainda.</p>
                )}
                {statement.length > 0 && (
                  <ul className="owner-list">
                    {statement.map((row) => (
                      <li key={row.period}>
                        <div className="line-top">
                          <p className="line-title">{statementLabel(row.period, statementGroup)}</p>
                          <p className="line-value">{formatBRL(row.revenueCents)}</p>
                        </div>
                        <p className="line-sub">
                          {row.orders} {row.orders === 1 ? "pedido feito" : "pedidos feitos"} · total{" "}
                          {formatBRL(row.totalCents)} · faturamento de {row.paidCount}{" "}
                          {row.paidCount === 1 ? "pedido pago" : "pedidos pagos"}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Pedidos */}
              <section className="owner-card">
                <h2>Pedidos</h2>
                <p className="owner-desc">
                  Pedido pago e confirmado pode ser impresso no cupom de 80mm da
                  impressora térmica da loja, pelo botão “Imprimir pedido”.
                </p>
                {orders.length === 0 && <p className="owner-desc">Nenhum pedido ainda.</p>}
                <ul className="owner-list">
                  {orders.slice(0, 20).map((o) => (
                    <li key={o.id}>
                      <div className="line-top">
                        <p className="order-name">
                          Pedido nº {o.number} · {o.customerName}
                          <PaymentBadge status={o.status} />
                        </p>
                        <p className="order-meta">
                          {orderDateTime(o.createdAt)} · {o.fulfillment === "DELIVERY" ? "Delivery" : "Retirada"} ·{" "}
                          <strong>{formatBRL(o.totalCents)}</strong>
                        </p>
                      </div>
                      <p className="order-items">
                        {o.items.map((it) => `${it.quantity}x ${it.name}`).join(" · ")}
                      </p>
                      {o.status === "PAGO" && (
                        <div className="line-actions">
                          <button type="button" onClick={() => setPrintOrder(o)} className="btn-pill">
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <PrinterIcon size={15} />
                              {o.printedAt ? "Imprimir de novo" : "Imprimir pedido"}
                            </span>
                          </button>
                          {o.printedAt && (
                            <span className="printed-note">Impresso às {orderTime(o.printedAt)}</span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              {/* Modo cozinha */}
              <section className="owner-card">
                <h2>
                  <PrinterIcon size={18} />
                  Modo cozinha — impressão automática
                </h2>
                <p className="owner-desc">
                  Uma tela para deixar aberta no aparelho da loja: ela
                  confere os pedidos a cada poucos segundos e imprime
                  sozinha o cupom de 80mm de cada pedido pago novo, sem
                  você precisar clicar em imprimir.
                </p>
                <button type="button" onClick={() => setKitchenOpen(true)} className="btn-pill" style={{ marginTop: 12 }}>
                  Abrir a tela da cozinha
                </button>
              </section>

              {/* Impressora */}
              <section className="owner-card">
                <h2>
                  <PrinterIcon size={18} />
                  Impressora da loja
                </h2>
                <p className="owner-desc">
                  Salve aqui o nome da impressora térmica e o endereço dela na
                  rede da loja, para identificar qual é a impressora dos pedidos.
                </p>
                <p className="owner-desc" style={{ marginTop: 8 }}>
                  Importante: quem imprime é o{" "}
                  <strong style={{ color: "var(--text)" }}>navegador do aparelho ligado à impressora</strong>{" "}
                  (por USB, Wi-Fi ou Bluetooth) — é na janela de impressão desse
                  aparelho que a impressora é escolhida. O nome e o IP salvos aqui
                  servem para <strong style={{ color: "var(--text)" }}>identificar a impressora na rede da loja</strong>;
                  o aplicativo não envia a impressão direto para o IP.
                </p>
                <div style={{ marginTop: 16 }}>
                  <label htmlFor="printer-name" className="field-label">
                    Nome da impressora
                  </label>
                  <input
                    id="printer-name"
                    type="text"
                    value={printerName}
                    onChange={(e) => setPrinterName(e.target.value)}
                    placeholder="Ex.: Impressora do balcão"
                    className="field-input"
                  />
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                    <div style={{ flex: "1 1 180px" }}>
                      <label htmlFor="printer-ip" className="field-label">
                        Endereço IP na rede da loja
                      </label>
                      <input
                        id="printer-ip"
                        type="text"
                        inputMode="decimal"
                        value={printerIp}
                        onChange={(e) => setPrinterIp(e.target.value)}
                        placeholder="Ex.: 192.168.0.100"
                        className="field-input"
                      />
                    </div>
                    <div style={{ width: 112 }}>
                      <label htmlFor="printer-port" className="field-label">
                        Porta
                      </label>
                      <input
                        id="printer-port"
                        type="number"
                        inputMode="numeric"
                        value={printerPort}
                        onChange={(e) => setPrinterPort(e.target.value)}
                        placeholder="9100"
                        className="field-input"
                      />
                    </div>
                  </div>
                  <p className="muted-sm">
                    A porta padrão das impressoras térmicas de rede é 9100 — só
                    mude se a sua impressora usar outra.
                  </p>
                </div>
                {printerSaved && <p className="saved-msg">Impressora salva.</p>}
                {printerError && (
                  <p role="alert" className="error-msg">
                    {printerError}
                  </p>
                )}
                <div className="btn-row">
                  <button type="button" onClick={savePrinter} className="btn-pill">
                    Salvar impressora
                  </button>
                  <button type="button" onClick={() => setTestOpen(true)} className="btn-pill-outline">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <PrinterIcon size={16} /> Imprimir teste
                    </span>
                  </button>
                </div>
              </section>

              {/* Taxa de entrega */}
              <section className="owner-card">
                <h2>Taxa de entrega</h2>
                <p className="owner-desc" style={{ marginTop: 12 }}>
                  Hoje a taxa está{" "}
                  <strong style={{ color: "var(--text)" }}>
                    {settings?.deliveryFeeCents != null
                      ? `definida em ${formatBRL(settings.deliveryFeeCents)}`
                      : "como “a confirmar”"}
                  </strong>
                  . Defina um valor fixo para ela entrar automaticamente no total dos
                  pedidos de delivery, ou volte para “a confirmar”.
                </p>
                <div className="owner-form-row" style={{ marginTop: 12 }}>
                  <label htmlFor="fee-input" style={{ fontSize: 14, fontWeight: 600 }}>
                    Taxa (R$)
                  </label>
                  <input
                    id="fee-input"
                    type="text"
                    inputMode="decimal"
                    value={feeDraft}
                    onChange={(e) => setFeeDraft(e.target.value)}
                    placeholder="Ex.: 7,00"
                    className="field-input input-narrow"
                  />
                  <button type="button" onClick={saveFeeDraft} className="btn-pill">
                    Salvar taxa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeeSaved(false);
                      void saveFee(null);
                    }}
                    className="btn-pill-outline"
                  >
                    Deixar “a confirmar”
                  </button>
                </div>
                {feeSaved && <p className="saved-msg">Taxa salva.</p>}
                {feeError && (
                  <p role="alert" className="error-msg">
                    {feeError}
                  </p>
                )}
              </section>

              {/* Pagamento — Mercado Pago */}
              <section className="owner-card">
                <h2>Pagamento — Mercado Pago</h2>
                {paymentMode === "producao" ? (
                  <p className="mode-banner prod" role="status">
                    MODO ATUAL: PRODUÇÃO — o aplicativo está cobrando de verdade
                    pelo Mercado Pago (Pix, cartão e boleto), com o token de
                    produção.
                  </p>
                ) : (
                  <p className="mode-banner test" role="status">
                    MODO ATUAL: TESTE — nenhuma cobrança real é feita. Os pagamentos
                    usam o token de teste
                    {settings?.mpTestConnected
                      ? " conectado"
                      : " (nenhum conectado — o aplicativo usa o checkout de teste simulado)"}
                    .
                  </p>
                )}

                <div style={{ marginTop: 16 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Modo de pagamento</p>
                  <div className="radio-cards" role="radiogroup" aria-label="Modo de pagamento do Mercado Pago">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMode === "teste"}
                      onClick={() => void switchMode("teste")}
                      className={`radio-card ${paymentMode === "teste" ? "selected-espresso" : ""}`}
                    >
                      Modo de teste
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMode === "producao"}
                      onClick={() => void switchMode("producao")}
                      className={`radio-card ${paymentMode === "producao" ? "selected-red" : ""}`}
                    >
                      Modo de produção
                    </button>
                  </div>
                  <p className="muted-sm" style={{ marginTop: 8 }}>
                    Trocar de modo não apaga nenhum token nem nenhum pedido: o modo
                    só escolhe qual token o aplicativo usa. Em produção, a cobrança
                    é real e só acontece quando um cliente faz um pedido e paga.
                  </p>
                  {modeError && (
                    <p role="alert" className="error-msg">
                      {modeError}
                    </p>
                  )}
                </div>

                <p className="owner-desc" style={{ marginTop: 16 }}>
                  Token de teste:{" "}
                  <strong style={{ color: "var(--text)" }}>
                    {settings?.mpTestConnected ? "conectado" : "não conectado"}
                  </strong>
                  {" · "}Token de produção:{" "}
                  <strong style={{ color: "var(--text)" }}>
                    {settings?.mpProdConnected ? "conectado" : "não conectado"}
                  </strong>
                  . Cada token fica no seu próprio campo, guardado só no servidor —
                  ele nunca aparece de volta na tela. Nenhum dado de cartão é pedido
                  ou guardado pelo aplicativo.
                </p>

                <div className="info-box">
                  <p>
                    <strong>E o Pix no checkout?</strong>
                  </p>
                  <p>
                    O aplicativo não bloqueia nenhum meio de pagamento: a order é
                    criada na API de Orders sem restrição de meios, e quem decide o
                    que aparece no checkout é o Mercado Pago.
                  </p>
                  <ul>
                    <li>
                      <strong>Em produção:</strong> o Pix aparece no checkout porque a conta do Mercado Pago da loja
                      tem uma chave Pix cadastrada — junto com cartão e boleto.
                    </li>
                    <li>
                      <strong>Modo de teste:</strong> pagamentos Pix não podem ser feitos com credenciais de teste.
                      No checkout de teste, pague com um cartão de teste para
                      validar o fluxo.
                    </li>
                  </ul>
                </div>

                <div style={{ marginTop: 16 }}>
                  <label htmlFor="mp-token" className="field-label">
                    Access token de TESTE do Mercado Pago
                  </label>
                  <input
                    id="mp-token"
                    type="password"
                    value={testToken}
                    onChange={(e) => setTestToken(e.target.value)}
                    placeholder={
                      settings?.mpTestConnected
                        ? "Token de teste conectado — digite outro para trocar"
                        : "TEST-… (do painel de desenvolvedor do Mercado Pago)"
                    }
                    autoComplete="off"
                    className="field-input"
                  />
                  <label htmlFor="mp-prod-token" className="field-label">
                    Access token de PRODUÇÃO do Mercado Pago
                  </label>
                  <input
                    id="mp-prod-token"
                    type="password"
                    value={prodToken}
                    onChange={(e) => setProdToken(e.target.value)}
                    placeholder={
                      settings?.mpProdConnected
                        ? "Token de produção conectado — digite outro para trocar"
                        : "APP_USR-… (credenciais de produção do painel de desenvolvedor)"
                    }
                    autoComplete="off"
                    className="field-input"
                  />
                  <p className="muted-sm">
                    Com este token conectado e o modo de produção ativado, os
                    pedidos novos são cobrados de verdade. O token de teste e os
                    pedidos de teste continuam guardados.
                  </p>
                  <label htmlFor="mp-base" className="field-label">
                    Endereço público do aplicativo (para retorno do checkout)
                  </label>
                  <input
                    id="mp-base"
                    type="url"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder={settings?.returnBaseUrl ?? "https://…"}
                    className="field-input"
                  />
                  <p className="muted-sm">
                    É o endereço onde o aplicativo fica publicado; na API de Orders
                    ele entra nas URLs de retorno do Checkout Pro (sucesso, pendente
                    e falha), para o cliente voltar ao aplicativo depois de pagar —
                    vale para teste e produção. As notificações de confirmação
                    (webhook, tópico “Order”) são configuradas no painel do Mercado
                    Pago, na própria aplicação.
                  </p>
                </div>
                <div className="btn-row">
                  <button type="button" onClick={() => void savePayment()} className="btn-pill">
                    Salvar configuração
                  </button>
                  <button
                    type="button"
                    onClick={() => void testMpConnection()}
                    disabled={mpTesting}
                    className="btn-pill-outline"
                  >
                    {mpTesting ? "Testando…" : "Testar conexão"}
                  </button>
                  {settings?.mpTestConnected && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaySaved(false);
                        void saveSettings({ mpTestToken: null }).then((r) => {
                          if (r.ok) setPaySaved(true);
                          else setPayError(r.error);
                        });
                      }}
                      className="btn-pill-outline"
                    >
                      Desconectar token de teste
                    </button>
                  )}
                  {settings?.mpProdConnected && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaySaved(false);
                        void saveSettings({ mpProdToken: null }).then((r) => {
                          if (r.ok) setPaySaved(true);
                          else setPayError(r.error);
                        });
                      }}
                      className="btn-pill-outline"
                    >
                      Desconectar token de produção
                    </button>
                  )}
                </div>
                {paySaved && <p className="saved-msg">Configuração salva.</p>}
                {payError && (
                  <p role="alert" className="error-msg">
                    {payError}
                  </p>
                )}
                {mpTest && (
                  <p role="status" className={mpTest.ok ? "saved-msg" : "error-msg"}>
                    {mpTestMessage()}
                    {mpTest.httpStatus !== null ? ` (HTTP ${mpTest.httpStatus})` : ""}
                  </p>
                )}
              </section>

              {/* Impressão automática — ponte do PC da loja */}
              <section className="owner-card">
                <h2>Impressão automática — ponte do PC</h2>
                <p className="owner-desc">
                  Token do feed de impressão:{" "}
                  <strong style={{ color: "var(--text)" }}>
                    {settings?.printFeedTokenConnected ? "conectado" : "não conectado"}
                  </strong>
                  . Esse token é a senha que a ponte de impressão (o programinha
                  que roda no PC da loja) usa para buscar os pedidos pagos. Ele
                  fica guardado só no servidor e nunca aparece de volta na tela
                  depois de salvo.
                </p>
                <p className="owner-desc">
                  Depois de gerar e salvar, copie o token e cole no{" "}
                  <code>config.json</code> da ponte, no campo{" "}
                  <code>feed.token</code> — junto com a URL do feed{" "}
                  <code>
                    {typeof window === "undefined" ? "" : window.location.origin}
                    /api/print-feed
                  </code>
                  . Sem esse token no <code>config.json</code>, a ponte não
                  imprime. Se trocar o token aqui, atualize o{" "}
                  <code>config.json</code> no PC também.
                </p>
                <div style={{ marginTop: 16 }}>
                  <label htmlFor="feed-token" className="field-label">
                    Token do feed de impressão
                  </label>
                  <input
                    id="feed-token"
                    type="password"
                    value={feedToken}
                    onChange={(e) => setFeedToken(e.target.value)}
                    placeholder={
                      settings?.printFeedTokenConnected
                        ? "Token conectado — gere outro para trocar"
                        : "Toque em “Gerar token” para criar um"
                    }
                    autoComplete="off"
                    className="field-input"
                  />
                </div>
                <div className="btn-row">
                  <button type="button" onClick={generateFeedToken} className="btn-pill-outline">
                    Gerar token
                  </button>
                  <button type="button" onClick={() => void saveFeedToken()} className="btn-pill">
                    Salvar token
                  </button>
                  {settings?.printFeedTokenConnected && (
                    <button
                      type="button"
                      onClick={() => {
                        setFeedSaved(false);
                        void saveSettings({ printFeedToken: null }).then((r) => {
                          if (r.ok) setFeedSaved(true);
                          else setFeedError(r.error);
                        });
                      }}
                      className="btn-pill-outline"
                    >
                      Desconectar token
                    </button>
                  )}
                </div>
                {feedSaved && <p className="saved-msg">Token do feed salvo.</p>}
                {feedError && (
                  <p role="alert" className="error-msg">
                    {feedError}
                  </p>
                )}
              </section>

              {/* Cardápio */}
              <section className="owner-card">
                <h2>Cardápio</h2>
                <p className="owner-desc">
                  Edite o nome, a descrição, o preço e a disponibilidade de cada
                  item. As mudanças valem na hora na página dos clientes e nos
                  pedidos novos — pedidos já feitos não mudam. Nenhum item é
                  apagado: para tirar um item de venda, desmarque “Disponível”.
                </p>
                <label className="search-pill" style={{ marginTop: 12 }}>
                  <SearchIcon size={17} />
                  <input
                    type="search"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Buscar item… (ex.: tucumã, nº 21)"
                    aria-label="Buscar item do cardápio para editar"
                  />
                  {menuSearch && (
                    <button
                      type="button"
                      aria-label="Limpar busca do cardápio"
                      onClick={() => setMenuSearch("")}
                      className="search-clear"
                    >
                      <XIcon size={15} />
                    </button>
                  )}
                </label>
                {groups.length === 0 && (
                  <p className="owner-desc">Nenhum item encontrado para essa busca.</p>
                )}
                {groups.map((g) => (
                  <div key={g.slug} style={{ marginTop: 24 }}>
                    <h3 className="section-title">{g.title}</h3>
                    <div>
                      {g.items.map((item) => (
                        <MenuItemEditor
                          key={item.code}
                          item={item}
                          onSaved={(code, patch) => {
                            setCategories((prev) =>
                              prev.map((c) => ({
                                ...c,
                                items: c.items.map((i) => (i.code === code ? { ...i, ...patch } : i)),
                              })),
                            );
                          }}
                          onError={(msg) => setError(msg)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            </div>

            {error && (
              <p role="alert" className="error-msg" style={{ marginTop: 16 }}>
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={() => void logout()}
              className="btn-pill-outline"
              style={{ marginTop: 16, display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <LogOutIcon size={16} />
              Sair da área do dono
            </button>
          </>
        )}
      </main>

      {printOrder && (
        <PrintReceiptOverlay
          order={toReceipt(printOrder)}
          onClose={() => setPrintOrder(null)}
          onPrint={(o) => {
            const full = orders.find((x) => x.number === o.number);
            if (full) void markPrinted(full);
          }}
        />
      )}
      {testOpen && (
        <PrintTestReceiptOverlay
          printerName={printerName.trim() ? printerName.trim() : (settings?.printerName ?? null)}
          printerIp={printerIp.trim() ? printerIp.trim() : (settings?.printerIp ?? null)}
          printerPort={
            printerPort.trim() !== "" && Number.isInteger(Number(printerPort))
              ? Number(printerPort)
              : (settings?.printerPort ?? 9100)
          }
          onClose={() => setTestOpen(false)}
        />
      )}
    </div>
  );
}
