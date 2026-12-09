// Mapeamento de status da Orders API — função pura, sem dependência do
// banco, para poder ser testada sem o Prisma Client gerado.
export type MpOrderStatus = "processed" | "processing" | "waiting_payment" | "failed" | "canceled" | "expired" | string;

/** processed = pago; processing/waiting_payment = pendente; failed/canceled/expired = recusado. */
export function mapMpStatus(status: MpOrderStatus): "PAGO" | "PENDENTE" | "RECUSADO" | "AGUARDANDO_PAGAMENTO" {
  if (status === "processed") return "PAGO";
  if (status === "processing" || status === "waiting_payment") return "PENDENTE";
  if (status === "failed" || status === "canceled" || status === "expired") return "RECUSADO";
  return "AGUARDANDO_PAGAMENTO";
}
