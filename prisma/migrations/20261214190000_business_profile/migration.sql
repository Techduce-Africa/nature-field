CREATE TABLE "BusinessProfile" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "businessName" VARCHAR(150) NOT NULL DEFAULT '',
    "registeredName" VARCHAR(150) NOT NULL DEFAULT '',
    "registrationNumber" VARCHAR(60) NOT NULL DEFAULT '',
    "contactEmail" VARCHAR(254) NOT NULL DEFAULT '',
    "contactPhone" VARCHAR(60) NOT NULL DEFAULT '',
    "address" VARCHAR(500) NOT NULL DEFAULT '',
    "website" VARCHAR(500) NOT NULL DEFAULT '',
    "instagram" VARCHAR(500) NOT NULL DEFAULT '',
    "facebook" VARCHAR(500) NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessProfile_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BusinessProfile_singleton" CHECK ("id" = 1)
);

INSERT INTO "BusinessProfile" ("updatedAt") VALUES (CURRENT_TIMESTAMP);
