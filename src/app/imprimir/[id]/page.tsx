// Cupom do pedido para impressão — cupom HTML de 80mm, igual ao
// Receipt do app original (antes era texto puro num <pre>).
import { prisma } from "@/lib/prisma";
import { ReceiptCoupon, type ReceiptOrderData } from "@/components/receipt";
import { PrintButton } from "../print-button";

export const dynamic = "force-dynamic";

export default async function PrintPage({ params }: { params: { id: string } }) {
  const n = Number(params.id);
  const order = await prisma.order.findFirst({
    where: Number.isInteger(n) ? { number: n } : { id: params.id },
    include: { items: true },
  });
  if (!order) return <p>Pedido não encontrado.</p>;
  const data: ReceiptOrderData = {
    number: order.number,
    createdAt: order.createdAt.toISOString(),
    customerName: order.customerName,
    fulfillment: order.fulfillment,
    address: order.address,
    neighborhood: order.neighborhood,
    notes: order.notes,
    items: order.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      unitPriceCents: i.unitPriceCents,
      observation: i.observation,
    })),
    totalCents: order.totalCents,
    paymentMethod: order.paymentMethod,
    status: order.status,
  };
  return (
    <div className="receipt-page">
      <ReceiptCoupon order={data} />
      <p className="no-print" style={{ textAlign: "center", marginTop: 16 }}>
        <PrintButton />
      </p>
    </div>
  );
}
