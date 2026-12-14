-- CreateEnum
CREATE TYPE "DistributorStatus" AS ENUM ('active', 'suspended');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('draft', 'active', 'archived');

-- CreateEnum
CREATE TYPE "WholesaleOrderStatus" AS ENUM ('submitted', 'approved', 'fulfilled', 'rejected', 'cancelled');

-- CreateTable
CREATE TABLE "DistributorAccess" (
    "userId" TEXT NOT NULL,
    "businessName" VARCHAR(120) NOT NULL,
    "status" "DistributorStatus" NOT NULL DEFAULT 'active',
    "tierId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DistributorAccess_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" VARCHAR(4000) NOT NULL DEFAULT '',
    "category" VARCHAR(60) NOT NULL DEFAULT '',
    "status" "ProductStatus" NOT NULL DEFAULT 'draft',
    "mediaIds" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sku" VARCHAR(60) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "retailPriceMinor" INTEGER,
    "stockOnHand" INTEGER NOT NULL DEFAULT 0,
    "stockReserved" INTEGER NOT NULL DEFAULT 0,
    "lowStockAt" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "type" VARCHAR(30) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "onHandAfter" INTEGER NOT NULL,
    "reservedAfter" INTEGER NOT NULL,
    "reason" VARCHAR(300) NOT NULL DEFAULT '',
    "reference" VARCHAR(60) NOT NULL DEFAULT '',
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WholesaleSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "currency" CHAR(3) NOT NULL DEFAULT 'NGN',
    "minOrderMinor" INTEGER,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "WholesaleSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WholesaleTier" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(300) NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WholesaleTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WholesaleOffer" (
    "id" TEXT NOT NULL,
    "tierId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "packSize" INTEGER NOT NULL,
    "minPacks" INTEGER NOT NULL,
    "packPriceMinor" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WholesaleOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WholesaleCartItem" (
    "distributorId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "packs" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WholesaleCartItem_pkey" PRIMARY KEY ("distributorId","variantId")
);

-- CreateTable
CREATE TABLE "WholesaleOrder" (
    "id" TEXT NOT NULL,
    "reference" VARCHAR(30) NOT NULL,
    "distributorId" TEXT NOT NULL,
    "requestKey" VARCHAR(80) NOT NULL,
    "status" "WholesaleOrderStatus" NOT NULL DEFAULT 'submitted',
    "tierName" VARCHAR(80) NOT NULL,
    "settingsVersion" INTEGER NOT NULL,
    "tierVersion" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "totalPacks" INTEGER NOT NULL,
    "totalUnits" INTEGER NOT NULL,
    "subtotalMinor" INTEGER NOT NULL,
    "note" VARCHAR(500) NOT NULL DEFAULT '',
    "staffNote" VARCHAR(500) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WholesaleOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WholesaleOrderLine" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "sku" VARCHAR(60) NOT NULL,
    "productName" VARCHAR(150) NOT NULL,
    "variantName" VARCHAR(100) NOT NULL,
    "packs" INTEGER NOT NULL,
    "packSize" INTEGER NOT NULL,
    "units" INTEGER NOT NULL,
    "packPriceMinor" INTEGER NOT NULL,
    "lineTotalMinor" INTEGER NOT NULL,

    CONSTRAINT "WholesaleOrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");

-- CreateIndex
CREATE INDEX "Product_status_category_idx" ON "Product"("status", "category");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_sku_key" ON "ProductVariant"("sku");

-- CreateIndex
CREATE INDEX "StockMovement_variantId_createdAt_idx" ON "StockMovement"("variantId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WholesaleTier_name_key" ON "WholesaleTier"("name");

-- CreateIndex
CREATE UNIQUE INDEX "WholesaleOffer_tierId_variantId_key" ON "WholesaleOffer"("tierId", "variantId");

-- CreateIndex
CREATE UNIQUE INDEX "WholesaleOrder_reference_key" ON "WholesaleOrder"("reference");

-- CreateIndex
CREATE INDEX "WholesaleOrder_status_createdAt_idx" ON "WholesaleOrder"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WholesaleOrder_distributorId_requestKey_key" ON "WholesaleOrder"("distributorId", "requestKey");

-- AddForeignKey
ALTER TABLE "DistributorAccess" ADD CONSTRAINT "DistributorAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorAccess" ADD CONSTRAINT "DistributorAccess_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "WholesaleTier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WholesaleOffer" ADD CONSTRAINT "WholesaleOffer_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "WholesaleTier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WholesaleOffer" ADD CONSTRAINT "WholesaleOffer_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WholesaleCartItem" ADD CONSTRAINT "WholesaleCartItem_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "DistributorAccess"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WholesaleCartItem" ADD CONSTRAINT "WholesaleCartItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WholesaleOrder" ADD CONSTRAINT "WholesaleOrder_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "DistributorAccess"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WholesaleOrderLine" ADD CONSTRAINT "WholesaleOrderLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "WholesaleOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WholesaleOrderLine" ADD CONSTRAINT "WholesaleOrderLine_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
