-- CreateEnum
CREATE TYPE "RetailOrderStatus" AS ENUM ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('awaiting', 'paid', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('submitted', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "LedgerType" AS ENUM ('cashback', 'referral', 'adjustment', 'payout');

-- CreateEnum
CREATE TYPE "LedgerStatus" AS ENUM ('pending', 'available', 'paid', 'reversed');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('open', 'answered', 'closed');

-- AlterTable
ALTER TABLE "CustomerAccess" ADD COLUMN     "phone" VARCHAR(30) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "DistributorAccess" ADD COLUMN     "city" VARCHAR(80) NOT NULL DEFAULT '',
ADD COLUMN     "phone" VARCHAR(30) NOT NULL DEFAULT '',
ADD COLUMN     "referralCode" VARCHAR(20),
ADD COLUMN     "referredById" TEXT,
ADD COLUMN     "state" VARCHAR(80) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "WholesaleSettings" ADD COLUMN     "cashbackBasisPoints" INTEGER,
ADD COLUMN     "referralBasisPoints" INTEGER;

-- CreateTable
CREATE TABLE "RetailSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "currency" CHAR(3) NOT NULL DEFAULT 'NGN',
    "flatShippingMinor" INTEGER,
    "freeShippingFromMinor" INTEGER,
    "bankTransferEnabled" BOOLEAN NOT NULL DEFAULT false,
    "bankTransferDetails" VARCHAR(1000) NOT NULL DEFAULT '',
    "payOnDeliveryEnabled" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "RetailSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerAddress" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "label" VARCHAR(40) NOT NULL DEFAULT '',
    "recipient" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "line1" VARCHAR(150) NOT NULL,
    "line2" VARCHAR(150) NOT NULL DEFAULT '',
    "city" VARCHAR(80) NOT NULL,
    "state" VARCHAR(80) NOT NULL,
    "postalCode" VARCHAR(20) NOT NULL DEFAULT '',
    "country" CHAR(2) NOT NULL DEFAULT 'NG',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RetailCartItem" (
    "customerId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RetailCartItem_pkey" PRIMARY KEY ("customerId","variantId")
);

-- CreateTable
CREATE TABLE "RetailOrder" (
    "id" TEXT NOT NULL,
    "reference" VARCHAR(30) NOT NULL,
    "customerId" TEXT NOT NULL,
    "requestKey" VARCHAR(80) NOT NULL,
    "status" "RetailOrderStatus" NOT NULL DEFAULT 'pending_payment',
    "paymentMethod" VARCHAR(30) NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'awaiting',
    "settingsVersion" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "totalItems" INTEGER NOT NULL,
    "subtotalMinor" INTEGER NOT NULL,
    "shippingMinor" INTEGER NOT NULL,
    "totalMinor" INTEGER NOT NULL,
    "shippingAddress" JSONB NOT NULL,
    "note" VARCHAR(500) NOT NULL DEFAULT '',
    "staffNote" VARCHAR(500) NOT NULL DEFAULT '',
    "trackingNumber" VARCHAR(80) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RetailOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RetailOrderLine" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "sku" VARCHAR(60) NOT NULL,
    "productName" VARCHAR(150) NOT NULL,
    "variantName" VARCHAR(100) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPriceMinor" INTEGER NOT NULL,
    "lineTotalMinor" INTEGER NOT NULL,

    CONSTRAINT "RetailOrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "orderType" VARCHAR(10) NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderRef" VARCHAR(30) NOT NULL,
    "method" VARCHAR(30) NOT NULL,
    "providerRef" VARCHAR(120),
    "amountMinor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PaymentStatus" NOT NULL,
    "note" VARCHAR(300) NOT NULL DEFAULT '',
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DistributorApplication" (
    "id" TEXT NOT NULL,
    "reference" VARCHAR(30) NOT NULL,
    "businessName" VARCHAR(120) NOT NULL,
    "contactName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "city" VARCHAR(80) NOT NULL,
    "state" VARCHAR(80) NOT NULL,
    "businessType" VARCHAR(60) NOT NULL DEFAULT '',
    "message" VARCHAR(1500) NOT NULL DEFAULT '',
    "referralCode" VARCHAR(20) NOT NULL DEFAULT '',
    "status" "ApplicationStatus" NOT NULL DEFAULT 'submitted',
    "reviewNote" VARCHAR(500) NOT NULL DEFAULT '',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "distributorUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DistributorApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivationToken" (
    "tokenHash" CHAR(64) NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivationToken_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateTable
CREATE TABLE "DistributorLedgerEntry" (
    "id" TEXT NOT NULL,
    "distributorId" TEXT NOT NULL,
    "type" "LedgerType" NOT NULL,
    "status" "LedgerStatus" NOT NULL DEFAULT 'pending',
    "amountMinor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "orderId" TEXT,
    "orderRef" VARCHAR(30) NOT NULL DEFAULT '',
    "description" VARCHAR(300) NOT NULL DEFAULT '',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DistributorLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" VARCHAR(40) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "body" VARCHAR(500) NOT NULL DEFAULT '',
    "link" VARCHAR(200) NOT NULL DEFAULT '',
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportTicket" (
    "id" TEXT NOT NULL,
    "reference" VARCHAR(30) NOT NULL,
    "userId" TEXT NOT NULL,
    "portal" VARCHAR(12) NOT NULL,
    "subject" VARCHAR(150) NOT NULL,
    "orderRef" VARCHAR(30) NOT NULL DEFAULT '',
    "status" "TicketStatus" NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportMessage" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "fromStaff" BOOLEAN NOT NULL,
    "body" VARCHAR(3000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CustomerAddress_customerId_idx" ON "CustomerAddress"("customerId");

-- CreateIndex
CREATE UNIQUE INDEX "RetailOrder_reference_key" ON "RetailOrder"("reference");

-- CreateIndex
CREATE INDEX "RetailOrder_status_createdAt_idx" ON "RetailOrder"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RetailOrder_customerId_requestKey_key" ON "RetailOrder"("customerId", "requestKey");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_providerRef_key" ON "Payment"("providerRef");

-- CreateIndex
CREATE INDEX "Payment_orderType_orderId_idx" ON "Payment"("orderType", "orderId");

-- CreateIndex
CREATE UNIQUE INDEX "DistributorApplication_reference_key" ON "DistributorApplication"("reference");

-- CreateIndex
CREATE INDEX "DistributorApplication_status_createdAt_idx" ON "DistributorApplication"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DistributorApplication_email_idx" ON "DistributorApplication"("email");

-- CreateIndex
CREATE INDEX "ActivationToken_userId_idx" ON "ActivationToken"("userId");

-- CreateIndex
CREATE INDEX "DistributorLedgerEntry_distributorId_createdAt_idx" ON "DistributorLedgerEntry"("distributorId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DistributorLedgerEntry_distributorId_type_orderId_key" ON "DistributorLedgerEntry"("distributorId", "type", "orderId");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupportTicket_reference_key" ON "SupportTicket"("reference");

-- CreateIndex
CREATE INDEX "SupportTicket_status_updatedAt_idx" ON "SupportTicket"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "SupportTicket_userId_idx" ON "SupportTicket"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DistributorAccess_referralCode_key" ON "DistributorAccess"("referralCode");

-- AddForeignKey
ALTER TABLE "DistributorAccess" ADD CONSTRAINT "DistributorAccess_referredById_fkey" FOREIGN KEY ("referredById") REFERENCES "DistributorAccess"("userId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerAccess"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailCartItem" ADD CONSTRAINT "RetailCartItem_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerAccess"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailCartItem" ADD CONSTRAINT "RetailCartItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailOrder" ADD CONSTRAINT "RetailOrder_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerAccess"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailOrderLine" ADD CONSTRAINT "RetailOrderLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "RetailOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailOrderLine" ADD CONSTRAINT "RetailOrderLine_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorLedgerEntry" ADD CONSTRAINT "DistributorLedgerEntry_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "DistributorAccess"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "SupportTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
