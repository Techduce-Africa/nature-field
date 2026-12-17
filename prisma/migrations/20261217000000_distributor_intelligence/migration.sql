-- Add country field to DistributorAccess
ALTER TABLE "DistributorAccess" ADD COLUMN "country" CHAR(2) NOT NULL DEFAULT 'NG';

-- Create DistributorCheckIn table
CREATE TABLE "DistributorCheckIn" (
    "id"            TEXT NOT NULL,
    "distributorId" TEXT NOT NULL,
    "staffId"       TEXT NOT NULL,
    "checkInType"   VARCHAR(40) NOT NULL,
    "outcome"       VARCHAR(40) NOT NULL DEFAULT '',
    "notes"         VARCHAR(1000) NOT NULL DEFAULT '',
    "followUpDate"  TIMESTAMP(3),
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DistributorCheckIn_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DistributorCheckIn_distributorId_createdAt_idx" ON "DistributorCheckIn"("distributorId", "createdAt");
CREATE INDEX "DistributorCheckIn_staffId_createdAt_idx"       ON "DistributorCheckIn"("staffId", "createdAt");

ALTER TABLE "DistributorCheckIn"
    ADD CONSTRAINT "DistributorCheckIn_distributorId_fkey"
    FOREIGN KEY ("distributorId") REFERENCES "DistributorAccess"("userId")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DistributorCheckIn"
    ADD CONSTRAINT "DistributorCheckIn_staffId_fkey"
    FOREIGN KEY ("staffId") REFERENCES "StaffAccess"("userId")
    ON DELETE RESTRICT ON UPDATE CASCADE;
