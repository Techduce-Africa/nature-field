import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

export function connectDatabase(url: string) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, connectionTimeoutMillis: 3000 }) });
}

export type Database = ReturnType<typeof connectDatabase>;

export async function postgresVersion(db: Database) {
  const [server] = await db.$queryRaw<{ version: string; major: number }[]>`
    SELECT current_setting('server_version') AS version,
           current_setting('server_version_num')::integer / 10000 AS major`;
  if (server?.major !== 18) throw new Error('PostgreSQL 18 is required.');
  return server.version;
}

export async function checkFoundationSchema(db: Pick<Database, '$queryRaw'>) {
  await db.$queryRaw`
    SELECT 1
    FROM "User", "Account", "Session", "Verification", "StaffAccess", "CustomerAccess",
         "BusinessProfile", "SettingDraft", "AuditEvent", "OutboxEvent", "MediaAsset", "ContentPost", "ContentRevision",
         "DistributorAccess", "Product", "ProductVariant", "StockMovement", "WholesaleSettings",
         "WholesaleTier", "WholesaleOffer", "WholesaleCartItem", "WholesaleOrder", "WholesaleOrderLine",
         "DistributorApplication", "ActivationToken"
    LIMIT 0`;
}
