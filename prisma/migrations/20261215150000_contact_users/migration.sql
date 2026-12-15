-- ContactEntry: stores public contact form submissions
CREATE TYPE "ContactStatus" AS ENUM ('new', 'read', 'archived');
CREATE TABLE "ContactEntry" (
    "id"        TEXT NOT NULL,
    "name"      VARCHAR(100) NOT NULL,
    "email"     VARCHAR(254) NOT NULL,
    "subject"   VARCHAR(150) NOT NULL,
    "message"   VARCHAR(3000) NOT NULL,
    "status"    "ContactStatus" NOT NULL DEFAULT 'new',
    "ipAddress" VARCHAR(45) NOT NULL DEFAULT '',
    "userAgent" VARCHAR(300) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContactEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ContactEntry_status_createdAt_idx" ON "ContactEntry"("status", "createdAt");
CREATE INDEX "ContactEntry_ipAddress_createdAt_idx" ON "ContactEntry"("ipAddress", "createdAt");

-- PasswordResetToken: admin-generated reset links; SHA-256 hash of the plaintext token is stored
CREATE TABLE "PasswordResetToken" (
    "tokenHash" CHAR(64) NOT NULL,
    "userId"    TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt"    TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("tokenHash")
);
CREATE INDEX "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");

-- ImpersonationLog: audit trail for admin impersonation sessions
CREATE TABLE "ImpersonationLog" (
    "id"        TEXT NOT NULL,
    "adminId"   TEXT NOT NULL,
    "targetId"  TEXT NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt"   TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ImpersonationLog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ImpersonationLog_tokenHash_key" ON "ImpersonationLog"("tokenHash");
CREATE INDEX "ImpersonationLog_adminId_startedAt_idx" ON "ImpersonationLog"("adminId", "startedAt");
