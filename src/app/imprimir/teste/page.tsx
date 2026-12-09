import { PrintButton } from "../print-button";

export default function TestReceipt() {
  return (
    <div>
      <div className="receipt">
        <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>
{`CONCEITO DE CAFE
Rua Paulo Lopes, 12 - Coroado 2
Manaus/AM - (92) 99297-1713
--------------------------------
CUPOM DE TESTE
Impressora da loja - teste de
impressao termica 80mm
--------------------------------
Obrigado pela preferencia!`}
        </pre>
      </div>
      <p className="no-print" style={{ textAlign: "center" }}>
        <PrintButton />
      </p>
    </div>
  );
}
