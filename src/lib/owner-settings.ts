// Helpers puros da rota /api/owner/settings (testáveis sem banco).
// O token do feed de impressão NUNCA volta para o cliente: a visão
// pública só diz se há um token conectado, como já é feito com os
// tokens do Mercado Pago.
import type { Settings } from "@prisma/client";

/** O que a área do dono recebe de /api/owner/settings (sem nenhum token). */
export interface SettingsPublicView {
  paymentMode: string;
  mpTestConnected: boolean;
  mpProdConnected: boolean;
  printFeedTokenConnected: boolean;
  returnBaseUrl: string | null;
  deliveryFeeCents: number | null;
  printerName: string | null;
  printerIp: string | null;
  printerPort: number;
}

export function settingsPublicView(s: Settings | null): SettingsPublicView | null {
  if (!s) return null;
  return {
    paymentMode: s.paymentMode,
    mpTestConnected: Boolean(s.mpTestToken),
    mpProdConnected: Boolean(s.mpProdToken),
    printFeedTokenConnected: Boolean(s.printFeedToken),
    returnBaseUrl: s.returnBaseUrl,
    deliveryFeeCents: s.deliveryFeeCents,
    printerName: s.printerName,
    printerIp: s.printerIp,
    printerPort: s.printerPort,
  };
}

/**
 * Normaliza o campo printFeedToken de um PATCH de settings:
 * - undefined = campo não enviado (não muda nada);
 * - null ou string vazia/só espaços = limpa o token;
 * - string com valor = salva aparada (trim).
 * Devolve o valor pronto para o Prisma (ou undefined para não tocar).
 */
export function normalizePrintFeedToken(
  value: string | null | undefined,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}
