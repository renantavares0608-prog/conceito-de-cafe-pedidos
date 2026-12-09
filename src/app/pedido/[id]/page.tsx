import { prisma } from "@/lib/prisma";
import { formatBRL } from "@/lib/menu-data";
import { buildWhatsAppLink, whatsappOrderMessage } from "@/lib/orders";
import Link from "next/link";
import { PayButton, RefreshButton } from "./actions";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { status?: string } }) {
  const n = Number(params.id);
  const order = await prisma.order.findFirst({
    where: Number.isInteger(n) ? { number: n } : { id: params.id },
    include: { items: true },
  });
  if (!order) return <p>Pedido não encontrado.</p>;

  const isPaid = order.status === "PAGO";
  const waLink = isPaid
    ? buildWhatsAppLink(
        "5592992971713",
        whatsappOrderMessage({
          number: order.number,
          customerName: order.customerName,
          fulfillment: order.fulfillment,
          address: order.address,
          neighborhood: order.neighborhood,
          items: order.items,
          totalCents: order.totalCents,
          paymentMethod: order.paymentMethod,
        }),
      )
    : null;

  return (
    <div>
      <h2>Pedido nº {order.number}</h2>
      <p>
        Status: <span className={`badge ${isPaid ? "paid" : ""}`}>{isPaid ? "PAGO" : order.status}</span>
      </p>
      {searchParams.status === "sucesso" && !isPaid && (
        <p>Pagamento enviado. Estamos confirmando com o Mercado Pago — atualize a página.</p>
      )}
      <div className="card">
        <p><strong>{order.customerName}</strong> — {order.fulfillment === "DELIVERY" ? `Delivery: ${order.address ?? ""} ${order.neighborhood ?? ""}` : "Retirada no local"}</p>
        {order.items.map((i) => (
          <p key={i.id}>
            {i.quantity}x {i.name} — {formatBRL(i.unitPriceCents * i.quantity)}
            {i.observation ? ` (${i.observation})` : ""}
          </p>
        ))}
        <p><strong>Total: {formatBRL(order.totalCents)}</strong></p>
        {order.paymentMethod && <p>Pagamento: {order.paymentMethod}</p>}
      </div>

      {!isPaid && (
        <div className="card">
          <h3>Pagamento</h3>
          <p>Você paga no checkout do Mercado Pago — Pix, cartão ou boleto.</p>
          <PayButton orderId={order.id} />
          <p style={{ marginTop: 10 }}>
            <RefreshButton orderNumber={order.number} />
          </p>
        </div>
      )}

      {isPaid && (
        <div className="card">
          <h3>Pagamento confirmado ✅</h3>
          <p>Agora envie o pedido no WhatsApp da loja:</p>
          <a href={waLink ?? "#"} target="_blank" rel="noreferrer">
            <button>Enviar pedido no WhatsApp</button>
          </a>{" "}
          <Link href={`/imprimir/${order.number}`}>
            <button className="secondary">Ver cupom</button>
          </Link>
        </div>
      )}
    </div>
  );
}
