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
        <header className="brandbar">
          <div className="brandbar-inner">
            <h1>
              Conceito de <span>Café</span>
            </h1>
            <p>O sabor de Manaus começa aqui — Rua Paulo Lopes, nº 12, Coroado 2, Manaus/AM</p>
          </div>
        </header>
        <main>{children}</main>
        <footer>
          Conceito de Café — Café, sabor &amp; bons momentos · <a href="/dono">Área do dono</a>
        </footer>
      </body>
    </html>
  );
}
