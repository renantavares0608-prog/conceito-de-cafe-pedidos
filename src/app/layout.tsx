import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Conceito de Café — Pedidos",
  description:
    "Peça online no Conceito de Café, Coroado 2, Manaus/AM. Pague com Pix, cartão ou boleto e retire ou receba em casa.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        <main className="layout-main">{children}</main>
      </body>
    </html>
  );
}
