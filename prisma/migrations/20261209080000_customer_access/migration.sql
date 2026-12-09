CREATE TABLE "CustomerAccess" (
    "userId" TEXT NOT NULL,
    "displayName" VARCHAR(100) NOT NULL,
    "active" BOOLEAN NOT NULL,
    CONSTRAINT "CustomerAccess_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "CustomerAccess"
    ADD CONSTRAINT "CustomerAccess_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
