// Seed idempotente: 5 categorias, 112 itens do cardápio, 1 linha de settings.
// Não cria senha do dono nem pedidos. Preços em centavos; itens sem preço
// verificado entram com priceCents NULL (a confirmar na Área do dono).
import { PrismaClient } from "@prisma/client";
import { CATEGORIES, MENU_ITEMS } from "../src/lib/menu-data";

const prisma = new PrismaClient();

async function main() {
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: { slug: cat.slug, name: cat.name },
    });
  }
  const cats = await prisma.category.findMany();
  const catId = (slug: string) => cats.find((c) => c.slug === slug)!.id;

  for (const item of MENU_ITEMS) {
    await prisma.menuItem.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        description: item.description ?? null,
        priceCents: item.priceCents,
        needsConfirmation: item.needsConfirmation ?? false,
        categoryId: catId(item.category),
      },
      create: {
        code: item.code,
        name: item.name,
        description: item.description ?? null,
        priceCents: item.priceCents,
        needsConfirmation: item.needsConfirmation ?? false,
        categoryId: catId(item.category),
      },
    });
  }

  const settings = await prisma.settings.findFirst();
  if (!settings) {
    await prisma.settings.create({ data: { paymentMode: "TESTE" } });
  }

  // Taxa de entrega padrão (Coroado, R$ 5,00): só preenche quando o dono
  // nunca definiu um valor (deliveryFeeCents null). Nunca sobrescreve o
  // valor definido pelo dono na Área do dono — seguro para re-execuções
  // do seed a cada build.
  await prisma.settings.updateMany({
    where: { deliveryFeeCents: null },
    data: { deliveryFeeCents: 500 },
  });

  const counts = {
    categories: await prisma.category.count(),
    menuItems: await prisma.menuItem.count(),
    todo: await prisma.menuItem.count({ where: { needsConfirmation: true } }),
    orders: await prisma.order.count(),
  };
  console.log("Seed OK:", JSON.stringify(counts));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
