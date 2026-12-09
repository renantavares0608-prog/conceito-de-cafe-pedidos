import { PrismaClient } from "@prisma/client";

// PrismaClient valida DATABASE_URL na construção. Na Vercel, a variável
// pode não existir durante o build (coleta de dados das páginas), o que
// derrubava o build com "Failed to collect page data" em /api/menu.
// Por isso o cliente só é criado na primeira query, nunca no import.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalForPrisma.prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(client)
      : value;
  },
});
