import { randomBytes } from 'node:crypto';
import { createFoundationApp } from './app';
import { authConfig, databaseUrl } from './config';
import { connectDatabase, postgresVersion } from './db';
import { createIdentity } from './identity';

async function main() {
  const [command, email, role = 'admin'] = process.argv.slice(2);
  const db = connectDatabase(databaseUrl());
  if (command !== 'serve') {
    try {
      if (command === 'check') {
        console.info(`Connected to PostgreSQL ${await postgresVersion(db)}`);
        return;
      }
      if (command !== 'provision' || process.env.NODE_ENV === 'production' ||
        process.env.NF_ALLOW_DEV_SEED !== 'true' || !email?.endsWith('@example.test') ||
        (role !== 'admin' && role !== 'viewer')) {
        throw new Error('Development provisioning requires NF_ALLOW_DEV_SEED=true and an @example.test email.');
      }
      const { origin, secret } = authConfig();
      const password = randomBytes(24).toString('base64url');
      const auth = createIdentity(db, origin, secret);
      const { user } = await auth.api.signUpEmail({ body: { email, password, name: email } });
      await db.staffAccess.create({ data: { userId: user.id, role, status: 'active' } });
      console.info(`Local staff password (shown once): ${password}`);
    } finally { await db.$disconnect(); }
    return;
  }
  const { origin, secret } = authConfig();
  try {
    await db.$connect();
    await postgresVersion(db);
    await db.$queryRaw`SELECT 1 FROM "StaffAccess", "OutboxEvent" LIMIT 0`;
  } catch (error) {
    await db.$disconnect();
    throw error;
  }
  const server = createFoundationApp(db, origin, secret).listen(3101, '127.0.0.1', () => {
    console.info('Foundation API: http://127.0.0.1:3101/api/foundation/v1/ready');
  });
  server.on('error', () => {
    console.error('Backend could not bind to port 3101.');
    process.exitCode = 1;
    void db.$disconnect();
  });
  const stop = () => server.close(() => void db.$disconnect());
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

main().catch(error => {
  // Connection errors may contain secret-bearing connection information.
  const safeMessage = error instanceof Error && /^(Set |Development provisioning|PostgreSQL 18)/.test(error.message);
  console.error(safeMessage ? error.message : 'Foundation command failed. Check PostgreSQL, migrations and account setup.');
  process.exitCode = 1;
});
