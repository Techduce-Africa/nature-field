import { setTimeout as delay } from 'node:timers/promises';
import { databaseUrl } from './config';
import { connectDatabase } from './db';

async function main() {
  const db = connectDatabase(databaseUrl());
  let running = true;
  const stop = () => { running = false; };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    while (running) {
      // Acknowledge foundation audit markers only; no external delivery is configured.
      await db.$executeRaw`
        UPDATE "OutboxEvent" SET "processedAt" = now()
        WHERE id IN (SELECT id FROM "OutboxEvent" WHERE "processedAt" IS NULL
          ORDER BY "createdAt" LIMIT 50 FOR UPDATE SKIP LOCKED)`;
      await delay(1000);
    }
  } finally { await db.$disconnect(); }
}

main().catch(() => {
  console.error('Outbox worker failed. Check PostgreSQL connectivity and migration status.');
  process.exitCode = 1;
});
