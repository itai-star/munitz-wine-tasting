-- CreateTable
CREATE TABLE "PromoWine" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromoWine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoOrder" (
    "id" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "notes" TEXT,
    "tier" INTEGER NOT NULL,
    "bottleCount" INTEGER NOT NULL,
    "listTotal" INTEGER NOT NULL,
    "discount" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "emailSent" BOOLEAN NOT NULL DEFAULT false,
    "isHandled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromoOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoOrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "wineName" TEXT NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "freeQuantity" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PromoOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PromoOrder_number_key" ON "PromoOrder"("number");

-- CreateIndex
CREATE INDEX "PromoOrder_createdAt_idx" ON "PromoOrder"("createdAt");

-- CreateIndex
CREATE INDEX "PromoOrderItem_orderId_idx" ON "PromoOrderItem"("orderId");

-- AddForeignKey
ALTER TABLE "PromoOrderItem" ADD CONSTRAINT "PromoOrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "PromoOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The offer opens with the wines of the shop, without the Parliament and Avihu.
INSERT INTO "PromoWine" ("id", "name", "color", "price", "position", "updatedAt") VALUES
  ('promo-talia', 'טליה 2025', 'לבן', 90, 1, CURRENT_TIMESTAMP),
  ('promo-ella-french', 'אלה פרנץ'' 2025', 'לבן', 100, 2, CURRENT_TIMESTAMP),
  ('promo-ella-gewurz', 'אלה גוורץ 2025', 'לבן', 100, 3, CURRENT_TIMESTAMP),
  ('promo-raanan-carignan', 'רענן קרניאן 2025', 'לבן', 100, 4, CURRENT_TIMESTAMP),
  ('promo-raanan-bituni', 'רענן ביתוני 2025', 'לבן', 100, 5, CURRENT_TIMESTAMP),
  ('promo-ella-vivania', 'אלה ויווניה 2024', 'אדום', 100, 6, CURRENT_TIMESTAMP),
  ('promo-tamara', 'תמרה 2024', 'אדום', 130, 7, CURRENT_TIMESTAMP),
  ('promo-shikma', 'שקמה 2024', 'אדום', 130, 8, CURRENT_TIMESTAMP),
  ('promo-arava', 'ערבה 2024', 'אדום', 130, 9, CURRENT_TIMESTAMP);
