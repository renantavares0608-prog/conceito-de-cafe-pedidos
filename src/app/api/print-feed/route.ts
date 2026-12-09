import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkFeedAuth, listFeedOrders } from "@/lib/print-feed";

export const dynamic = "force-dynamic";

// GET /api/print-feed?status=paid&printed=false — feed de pedidos pagos
// para a ponte de impressão do PC da loja (Bearer PRINT_FEED_TOKEN).
// Sem o parâmetro `printed`, devolve só os ainda não impressos.
export async function GET(req: Request) {
  const auth = await checkFeedAuth(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const url = new URL(req.url);
  const statusParam = url.searchParams.get("status");
  const printedParam = url.searchParams.get("printed");
  if (statusParam !== null && statusParam !== "paid") {
    return NextResponse.json({ error: "Parâmetro status inválido." }, { status: 400 });
  }
  if (printedParam !== null && printedParam !== "true" && printedParam !== "false") {
    return NextResponse.json({ error: "Parâmetro printed inválido." }, { status: 400 });
  }
  try {
    const orders = await listFeedOrders(prisma, printedParam === "true");
    return NextResponse.json({ orders });
  } catch (err) {
    console.error("GET /api/print-feed falhou:", err);
    return NextResponse.json(
      { error: "Feed de impressão indisponível no momento." },
      { status: 503 },
    );
  }
}
