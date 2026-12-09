import { randomBytes } from 'node:crypto';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { createFoundationApp } from './app';
import { authConfig, databaseUrl, stagingConfig } from './config';
import { connectDatabase, postgresVersion } from './db';
import { createIdentity } from './identity';
import { serveStagingFrontend } from './staging';

async function main() {
  const [command, email, role = 'admin'] = process.argv.slice(2);
  const staging = command === 'staging';
  const listener = staging ? stagingConfig() : { port: 3101, host: '127.0.0.1' };
  const dist = path.resolve('dist');
  if (staging) {
    try {
      await access(path.join(dist, 'index.html'));
    } catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error;
      throw new Error('Build the frontend with npm run build:staging before starting staging.');
    }
  }
  const db = connectDatabase(databaseUrl());
  if (command !== 'serve' && !staging) {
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
  const app = createFoundationApp(db, origin, secret);
  if (staging) serveStagingFrontend(app, dist);
  const server = app.listen(listener.port, listener.host, () => {
    console.info(`Listening on ${listener.host}:${listener.port}; readiness: /api/foundation/v1/ready`);
  });
  server.on('error', () => {
    console.error(`Backend could not bind to port ${listener.port}.`);
    process.exitCode = 1;
    void db.$disconnect();
  });
  const stop = () => server.close(() => void db.$disconnect());
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

main().catch(error => {
  // Connection errors may contain secret-bearing connection information.
  const safeMessage = error instanceof Error && /^(Set |Build the frontend|Development provisioning|PostgreSQL 18)/.test(error.message);
  console.error(safeMessage ? error.message : 'Foundation command failed. Check PostgreSQL, migrations and account setup.');
  process.exitCode = 1;
});
