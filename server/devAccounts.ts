// Creates disposable sign-in accounts for Developer Mode in the local development database only.
// Passwords are generated and written to the git-ignored .env.dev-accounts file, which the
// connected Vite dev server reads to prefill the sign-in forms.
import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { authConfig, databaseUrl } from './config';
import { connectDatabase } from './db';
import { createIdentity } from './identity';

const accounts = [
  { key: 'ADMIN', email: 'dev-admin@example.test', name: 'Developer administrator' },
  { key: 'CUSTOMER', email: 'dev-customer@example.test', name: 'Developer customer' },
  { key: 'DISTRIBUTOR', email: 'dev-distributor@example.test', name: 'Developer Distribution Ltd' },
] as const;

async function main() {
  const url = databaseUrl();
  const target = new URL(url);
  if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost'].includes(target.hostname)
    || decodeURIComponent(target.pathname) !== '/nature_field_dev') {
    throw new Error('Developer accounts can only be created in the local nature_field_dev database.');
  }
  const db = connectDatabase(url);
  const { origin, secret } = authConfig();
  const auth = createIdentity(db, origin, secret);
  const lines = ['# Local Developer Mode accounts (nature_field_dev only). Regenerate with npm run dev:accounts.'];
  try {
    for (const account of accounts) {
      // Recreate so the stored password always matches; these addresses are reserved for this script.
      await db.user.deleteMany({ where: { email: account.email } });
      const password = randomBytes(24).toString('base64url');
      const { user } = await auth.api.signUpEmail({ body: { email: account.email, password, name: account.name } });
      if (account.key === 'ADMIN') {
        await db.staffAccess.create({ data: { userId: user.id, role: 'admin', status: 'active' } });
      } else if (account.key === 'CUSTOMER') {
        await db.customerAccess.create({ data: { userId: user.id, displayName: account.name, active: true } });
      } else {
        const tier = await db.wholesaleTier.findFirst({ where: { active: true }, orderBy: { createdAt: 'asc' } });
        await db.distributorAccess.create({ data: { userId: user.id, businessName: account.name, tierId: tier?.id ?? null } });
      }
      lines.push(`NF_DEV_${account.key}_EMAIL=${account.email}`, `NF_DEV_${account.key}_PASSWORD=${password}`);
    }
    await writeFile('.env.dev-accounts', `${lines.join('\n')}\n`, { mode: 0o600 });
    console.info(`Developer accounts ready: ${accounts.map(a => a.email).join(', ')}. Restart the Vite dev server to prefill them.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Developer accounts could not be created.');
  process.exitCode = 1;
});
