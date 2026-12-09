// Cupom de teste da impressora — igual ao TestReceipt do app
// original: cupom HTML de 80mm com a identificação da impressora
// salva (nome, IP e porta), para confirmar na impressão qual é a
// impressora das configurações.
import { prisma } from "@/lib/prisma";
import { TestReceiptCoupon } from "@/components/receipt";
import { PrintButton } from "../print-button";

export const dynamic = "force-dynamic";

export default async function TestReceipt() {
  const settings = await prisma.settings.findFirst();
  return (
    <div className="receipt-page">
      <TestReceiptCoupon
        printerName={settings?.printerName ?? null}
        printerIp={settings?.printerIp ?? null}
        printerPort={settings?.printerPort ?? 9100}
      />
      <p className="no-print" style={{ textAlign: "center", marginTop: 16 }}>
        <PrintButton />
      </p>
    </div>
  );
}
