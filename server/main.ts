import { randomBytes } from 'node:crypto';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { createFoundationApp } from './app';
import { authConfig, databaseUrl, stagingConfig } from './config';
import { checkFoundationSchema, connectDatabase, postgresVersion } from './db';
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
  const url = databaseUrl();
  if (command === 'provision' && role === 'customer') {
    const target = new URL(url);
    if (!['127.0.0.1', 'localhost'].includes(target.hostname) ||
        !['/nature_field_dev', '/nature_field_test'].includes(target.pathname)) {
      throw new Error('Development provisioning for customers requires a dedicated loopback database.');
    }
  }
  const db = connectDatabase(url);
  if (command !== 'serve' && !staging) {
    try {
      if (command === 'check') {
        console.info(`Connected to PostgreSQL ${await postgresVersion(db)}`);
        return;
      }
      if (command !== 'provision' || process.env.NODE_ENV === 'production' ||
        process.env.NF_ALLOW_DEV_SEED !== 'true' || !email?.endsWith('@example.test') ||
        (role !== 'admin' && role !== 'viewer' && role !== 'customer')) {
        throw new Error('Development provisioning requires NF_ALLOW_DEV_SEED=true and an @example.test email.');
      }
      const { origin, secret } = authConfig();
      const password = role === 'customer' ? process.env.NF_DEV_CUSTOMER_PASSWORD : randomBytes(24).toString('base64url');
      if (!password || password.length < 20 || password.length > 128) {
        throw new Error('Set NF_DEV_CUSTOMER_PASSWORD to a disposable test password of 20–128 characters.');
      }
      const auth = createIdentity(db, origin, secret);
      const { user } = await auth.api.signUpEmail({ body: { email, password, name: email } });
      if (role === 'customer') {
        await db.customerAccess.create({ data: { userId: user.id, displayName: 'Development customer', active: true } });
        console.info('Development customer provisioned.');
      } else {
        await db.staffAccess.create({ data: { userId: user.id, role, status: 'active' } });
        console.info(`Local staff password (shown once): ${password}`);
      }
    } finally { await db.$disconnect(); }
    return;
  }
  const { origin, secret } = authConfig();
  try {
    await db.$connect();
    await postgresVersion(db);
    await checkFoundationSchema(db);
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
  const known = error instanceof Error && /^(Set |Build the frontend|Development provisioning|PostgreSQL 18)/.test(error.message);
  if (known) {
    console.error(error.message);
  } else {
    const code: string = error?.code ?? error?.errorCode ?? '';
    const name: string = error?.constructor?.name ?? 'Error';
    const msg: string = typeof error?.message === 'string' ? error.message : '';
    const relation = msg.match(/relation "(\w+)" does not exist/)?.[1];
    const unreachable = msg.includes("Can't reach database server") || msg.includes('Connection refused');
    const detail = code === 'P1001' || unreachable ? 'Cannot reach the database server.'
      : code === 'P1002' || msg.includes('timed out') ? 'Database connection timed out.'
      : relation ? `Table "${relation}" does not exist. Run prisma migrate deploy.`
      : code ? `Database error ${code}. Check migrations (prisma migrate deploy) and connectivity.`
      : 'Unexpected startup error. Check PostgreSQL connectivity, migrations and account setup.';
    console.error(`Startup failed [${name}${code ? ` ${code}` : ''}]: ${detail}`);
  }
  process.exitCode = 1;
});
