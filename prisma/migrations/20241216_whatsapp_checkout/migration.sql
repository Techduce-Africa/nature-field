-- WhatsApp checkout: add fields to RetailSettings and create PaymentProof table

ALTER TABLE "RetailSettings"
  ADD COLUMN IF NOT EXISTS "checkoutMode" VARCHAR(10) NOT NULL DEFAULT 'gateway',
  ADD COLUMN IF NOT EXISTS "whatsappNumber" VARCHAR(30) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "whatsappEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "whatsappConfirmedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "whatsappTemplate" VARCHAR(2000) NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS "PaymentProof" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "bankName" VARCHAR(100) NOT NULL,
  "note" VARCHAR(500) NOT NULL DEFAULT '',
  "receiptMime" VARCHAR(50) NOT NULL DEFAULT '',
  "receiptData" BYTEA,
  "verifiedById" TEXT NOT NULL,
  "verifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentProof_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentProof_orderId_key" UNIQUE ("orderId"),
  CONSTRAINT "PaymentProof_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "RetailOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
