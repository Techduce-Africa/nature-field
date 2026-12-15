-- CreateEnum
CREATE TYPE "KycCheckStatus" AS ENUM ('not_required', 'pending', 'verified', 'correction_requested', 'rejected');

-- CreateEnum
CREATE TYPE "KycDocumentStatus" AS ENUM ('submitted', 'accepted', 'rejected');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ApplicationStatus" ADD VALUE 'under_review';
ALTER TYPE "ApplicationStatus" ADD VALUE 'correction_requested';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "StaffRole" ADD VALUE 'operations';
ALTER TYPE "StaffRole" ADD VALUE 'catalogue';
ALTER TYPE "StaffRole" ADD VALUE 'fulfilment';
ALTER TYPE "StaffRole" ADD VALUE 'finance';
ALTER TYPE "StaffRole" ADD VALUE 'content';
ALTER TYPE "StaffRole" ADD VALUE 'support';
ALTER TYPE "StaffRole" ADD VALUE 'kyc_reviewer';

-- AlterTable
ALTER TABLE "DistributorApplication" ADD COLUMN     "address" VARCHAR(300) NOT NULL DEFAULT '',
ADD COLUMN     "applicantType" VARCHAR(20) NOT NULL DEFAULT 'business',
ADD COLUMN     "authorityRole" VARCHAR(80) NOT NULL DEFAULT '',
ADD COLUMN     "authorityStatus" "KycCheckStatus" NOT NULL DEFAULT 'not_required',
ADD COLUMN     "businessStatus" "KycCheckStatus" NOT NULL DEFAULT 'not_required',
ADD COLUMN     "cacNumber" VARCHAR(30) NOT NULL DEFAULT '',
ADD COLUMN     "category" VARCHAR(40) NOT NULL DEFAULT '',
ADD COLUMN     "idNumberLast4" VARCHAR(4) NOT NULL DEFAULT '',
ADD COLUMN     "idType" VARCHAR(40) NOT NULL DEFAULT '',
ADD COLUMN     "identityStatus" "KycCheckStatus" NOT NULL DEFAULT 'not_required',
ADD COLUMN     "registeredName" VARCHAR(150) NOT NULL DEFAULT '',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "KycDocument" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "requirement" VARCHAR(40) NOT NULL,
    "fileName" VARCHAR(200) NOT NULL,
    "mimeType" VARCHAR(120) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "checksum" CHAR(64) NOT NULL,
    "storageKey" TEXT NOT NULL,
    "status" "KycDocumentStatus" NOT NULL DEFAULT 'submitted',
    "reviewNote" VARCHAR(500) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KycDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KycReviewEvent" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" VARCHAR(40) NOT NULL,
    "scope" VARCHAR(20) NOT NULL,
    "note" VARCHAR(500) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KycReviewEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformSetting" (
    "key" VARCHAR(40) NOT NULL,
    "value" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "KycDocument_storageKey_key" ON "KycDocument"("storageKey");

-- CreateIndex
CREATE INDEX "KycDocument_applicationId_idx" ON "KycDocument"("applicationId");

-- CreateIndex
CREATE INDEX "KycReviewEvent_applicationId_createdAt_idx" ON "KycReviewEvent"("applicationId", "createdAt");

-- AddForeignKey
ALTER TABLE "KycDocument" ADD CONSTRAINT "KycDocument_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "DistributorApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycReviewEvent" ADD CONSTRAINT "KycReviewEvent_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "DistributorApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Applications submitted before KYC existed keep identityStatus 'not_required'; new applications start pending.
ALTER TABLE "DistributorApplication" ALTER COLUMN "identityStatus" SET DEFAULT 'pending';
