import { prisma } from "@/lib/prisma";
import { buildReceiptText } from "@/lib/receipt";
import { PrintButton } from "../print-button";

export const dynamic = "force-dynamic";

export default async function PrintPage({ params }: { params: { id: string } }) {
  const n = Number(params.id);
  const order = await prisma.order.findFirst({
    where: Number.isInteger(n) ? { number: n } : { id: params.id },
    include: { items: true },
  });
  if (!order) return <p>Pedido não encontrado.</p>;
  const text = buildReceiptText({
    number: order.number,
    createdAt: order.createdAt,
    customerName: order.customerName,
    fulfillment: order.fulfillment,
    address: order.address,
    neighborhood: order.neighborhood,
    items: order.items,
    totalCents: order.totalCents,
    paymentMethod: order.paymentMethod,
    status: order.status,
  });
  return (
    <div>
      <div className="receipt">
        <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{text}</pre>
      </div>
      <p className="no-print" style={{ textAlign: "center" }}>
        <PrintButton />
      </p>
    </div>
  );
}
