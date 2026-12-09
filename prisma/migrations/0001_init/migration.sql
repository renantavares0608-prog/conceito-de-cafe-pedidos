-- Conceito de Café — migração inicial 0001_init.
-- Deve corresponder a prisma/schema.prisma (prisma validate confere).

CREATE TYPE "PaymentMode" AS ENUM ('TESTE', 'PRODUCAO');
CREATE TYPE "OrderStatus" AS ENUM ('AGUARDANDO_PAGAMENTO', 'PAGO', 'PENDENTE', 'RECUSADO');
CREATE TYPE "Fulfillment" AS ENUM ('DELIVERY', 'RETIRADA');

CREATE TABLE "categories" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

CREATE TABLE "menu_items" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "priceCents" INTEGER,
  "needsConfirmation" BOOLEAN NOT NULL DEFAULT false,
  "available" BOOLEAN NOT NULL DEFAULT true,
  "categoryId" TEXT NOT NULL,
  CONSTRAINT "menu_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "menu_items_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "menu_items_code_key" ON "menu_items"("code");

CREATE TABLE "orders" (
  "id" TEXT NOT NULL,
  "number" SERIAL NOT NULL,
  "customerName" TEXT NOT NULL,
  "phone" TEXT,
  "fulfillment" "Fulfillment" NOT NULL,
  "address" TEXT,
  "neighborhood" TEXT,
  "notes" TEXT,
  "totalCents" INTEGER NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',
  "paymentMethod" TEXT,
  "mpOrderId" TEXT,
  "mpPaymentId" TEXT,
  "paidAt" TIMESTAMP(3),
  "printedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "orders_number_key" ON "orders"("number");

CREATE TABLE "order_items" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "menuItemId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPriceCents" INTEGER NOT NULL,
  "observation" TEXT,
  CONSTRAINT "order_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "order_items_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "order_items_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "menu_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "settings" (
  "id" TEXT NOT NULL,
  "paymentMode" "PaymentMode" NOT NULL DEFAULT 'TESTE',
  "mpTestToken" TEXT,
  "mpProdToken" TEXT,
  "returnBaseUrl" TEXT,
  "deliveryFeeCents" INTEGER,
  "printerName" TEXT,
  "printerIp" TEXT,
  "printerPort" INTEGER NOT NULL DEFAULT 9100,
  "ownerPasswordHash" TEXT,
  "ownerPasswordSalt" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "owner_sessions" (
  "id" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "owner_sessions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "owner_sessions_tokenHash_key" ON "owner_sessions"("tokenHash");
