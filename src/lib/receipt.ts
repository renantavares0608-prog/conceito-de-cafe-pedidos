// Cupom de 80mm (impressora térmica) — texto puro, sem acentos nas
// partes críticas, como na maioria das térmicas.
import { formatBRL } from "./menu-data";

export interface ReceiptOrder {
  number: number;
  createdAt: Date;
  customerName: string;
  fulfillment: "DELIVERY" | "RETIRADA";
  address?: string | null;
  neighborhood?: string | null;
  items: { name: string; quantity: number; unitPriceCents: number; observation?: string | null }[];
  totalCents: number;
  paymentMethod?: string | null;
  status: string;
}

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function buildReceiptText(order: ReceiptOrder): string {
  const line = "--------------------------------";
  const rows: string[] = [
    "CONCEITO DE CAFE",
    "Rua Paulo Lopes, 12 - Coroado 2",
    "Manaus/AM - (92) 99297-1713",
    line,
    `PEDIDO #${order.number} - ${order.status === "PAGO" ? "PAGO" : order.status}`,
    `${order.createdAt.toLocaleString("pt-BR", { timeZone: "America/Manaus" })}`,
    `Cliente: ${order.customerName}`,
    order.fulfillment === "DELIVERY"
      ? `Delivery: ${order.address ?? ""}${order.neighborhood ? ` - ${order.neighborhood}` : ""}`
      : "Retirada no local",
    line,
    ...order.items.map(
      (i) =>
        `${i.quantity}x ${i.name} - ${formatBRL(i.unitPriceCents * i.quantity)}${i.observation ? ` (${i.observation})` : ""}`,
    ),
    line,
    `TOTAL: ${formatBRL(order.totalCents)}`,
    order.paymentMethod ? `Pagamento: ${order.paymentMethod}` : "",
    line,
    "Obrigado pela preferencia!",
    "",
    "",
    "",
  ];
  return stripAccents(rows.filter((r) => r !== "").join("\n"));
}
