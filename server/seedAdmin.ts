// One-time script: grant admin StaffAccess to an existing production user.
// Usage: DATABASE_URL=postgres://... BETTER_AUTH_SECRET=... tsx server/seedAdmin.ts
import { authConfig, databaseUrl } from './config';
import { connectDatabase } from './db';
import { createIdentity } from './identity';

const TARGET_EMAIL = 'henry.techduce@gmail.com';

async function main() {
  const url = databaseUrl();
  const db = connectDatabase(url);
  const { origin, secret } = authConfig();
  const auth = createIdentity(db, origin, secret);

  console.info(`Looking up ${TARGET_EMAIL}…`);
  const found = await db.user.findUnique({ where: { email: TARGET_EMAIL } });
  let userId: string;

  if (!found) {
    console.info('User not found — creating account…');
    const tempPassword = crypto.randomUUID() + crypto.randomUUID();
    const result = await auth.api.signUpEmail({ body: { email: TARGET_EMAIL, password: tempPassword, name: 'Henry Admin' } });
    userId = result.user.id;
    console.info(`Account created: ${userId}`);
  } else {
    userId = found.id;
    console.info(`Found user: ${userId} (${found.name})`);
  }

  const existing = await db.staffAccess.findUnique({ where: { userId } });
  if (existing) {
    if (existing.role === 'admin' && existing.status === 'active') {
      console.info('Already admin — nothing to do.');
    } else {
      await db.staffAccess.update({ where: { userId }, data: { role: 'admin', status: 'active' } });
      console.info(`Updated StaffAccess ${userId} → admin/active.`);
    }
  } else {
    await db.staffAccess.create({ data: { userId, role: 'admin', status: 'active' } });
    console.info(`Created StaffAccess ${userId} → admin/active.`);
  }

  await db.$disconnect();
  console.info('Done. henry.techduce@gmail.com now has full admin access.');
}

main().catch(error => { console.error(error); process.exit(1); });
