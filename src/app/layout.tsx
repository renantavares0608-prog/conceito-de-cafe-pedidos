import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Conceito de Café — Pedidos",
  description: "Peça online no Conceito de Café, Coroado 2, Manaus/AM. Pague com Pix, cartão ou boleto e retire ou receba em casa.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <h1>Conceito de Café ☕</h1>
          <p>O sabor de Manaus começa aqui — Rua Paulo Lopes, nº 12, Coroado 2, Manaus/AM</p>
          <p>Ter–Sáb 6h–19h · Dom 6h–13h · WhatsApp (92) 99297-1713</p>
        </header>
        <main>{children}</main>
        <footer>
          Conceito de Café — Café, sabor &amp; bons momentos · <a href="/dono">Área do dono</a>
        </footer>
      </body>
    </html>
  );
}
