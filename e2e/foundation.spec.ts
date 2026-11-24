import { randomBytes, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { authConfig, databaseUrl } from '../server/config';
import { connectDatabase } from '../server/db';
import { createIdentity } from '../server/identity';

test('connected staff can sign in, save a draft, reload and sign out', async ({ page }) => {
  const url = databaseUrl();
  expect(decodeURIComponent(new URL(url).pathname)).toBe('/nature_field_test');
  const db = connectDatabase(url);
  const { origin, secret } = authConfig();
  const email = `e2e-${randomUUID()}@example.test`;
  const password = randomBytes(24).toString('base64url');
  try {
    const { user } = await createIdentity(db, origin, secret).api.signUpEmail({ body: { email, password, name: 'Browser test' } });
    await db.staffAccess.create({ data: { userId: user.id, role: 'admin', status: 'active' } });
  } finally { await db.$disconnect(); }
  await page.goto('/admin/auth');
  const panel = page.getByRole('heading', { name: 'Connected foundation' }).locator('..');
  await panel.getByLabel('Staff email').fill(email);
  await panel.getByLabel('Password', { exact: true }).fill(password);
  await panel.getByRole('button', { name: 'Sign in to local backend' }).click();
  await expect(panel.getByText(`Signed in as ${email}`)).toBeVisible();
  const label = 'Browser verification draft';
  await panel.getByLabel('Draft label').fill(label);
  await panel.getByRole('button', { name: 'Create draft' }).click();
  await expect(panel.getByText(label, { exact: true })).toBeVisible();
  await page.reload();
  await expect(panel.getByText(label, { exact: true })).toBeVisible();
  await panel.getByRole('button', { name: 'Sign out of local backend' }).click();
  await expect(panel.getByRole('button', { name: 'Sign in to local backend' })).toBeVisible();
});
