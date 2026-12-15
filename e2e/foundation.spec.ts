import { randomBytes, randomUUID } from 'node:crypto';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { authConfig, databaseUrl } from '../server/config';
import { connectDatabase } from '../server/db';
import { createIdentity } from '../server/identity';

test('connected staff authentication and protected foundation workspace', async ({ page }) => {
  test.setTimeout(150000);
  const url = databaseUrl();
  expect(decodeURIComponent(new URL(url).pathname)).toBe('/nature_field_test');
  const db = connectDatabase(url);
  const { origin, secret } = authConfig();
  const email = `e2e-${randomUUID()}@example.test`;
  const password = randomBytes(24).toString('base64url');
  let userId = '';
  try {
    const { user } = await createIdentity(db, origin, secret).api.signUpEmail({ body: { email, password, name: 'Browser test' } });
    userId = user.id;
    await db.staffAccess.create({ data: { userId, role: 'admin', status: 'active' } });

    await page.goto('/admin/foundation');
    await expect(page).toHaveURL(/\/admin\/auth\?next=/);
    if (process.env.NF_AUTH_SCREENSHOTS) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(page.getByLabel('Staff email')).toBeVisible();
      await page.screenshot({ path: path.join(process.env.NF_AUTH_SCREENSHOTS, 'staff-sign-in.png'), fullPage: true });
    }
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    await page.getByLabel('Staff email').fill('bad-email');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await page.getByLabel('Staff email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('incorrect-password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'could not be verified' })).toBeVisible();
    await page.goto('/admin/auth?next=https%3A%2F%2Fexample.com');
    await expect(page.getByText(/requested staff screen is not available/)).toBeVisible();
    await page.goto('/admin/dashboard?dev=1');
    await expect(page).toHaveURL(/\/admin\/auth\?next=%2Fadmin%3Fdev%3D1$/);
    await page.getByLabel('Staff email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/\/admin(?:\?dev=1)?$/);
    await expect(page.getByRole('heading', { name: 'Operations overview' })).toBeVisible();
    await page.goto('/admin/foundation');
    const cookie = (await page.context().cookies()).find(item => item.name.includes('session_token'));
    expect(cookie?.httpOnly).toBe(true);
    const leaked = await page.evaluate(({ password, token }) =>
      Object.values(localStorage).some(value => value.includes(password) || value.includes(token)),
    { password, token: cookie?.value ?? '' });
    expect(leaked).toBe(false);
    const panel = page.getByRole('heading', { name: 'Connected foundation' }).locator('..');
    await expect(panel.getByText(`Signed in as ${email}`)).toBeVisible();
    await panel.getByLabel('Draft label').fill('Browser verification draft');
    await panel.getByRole('button', { name: 'Create draft' }).click();
    await expect(panel.getByText('Browser verification draft', { exact: true })).toBeVisible();
    await page.reload();
    await expect(panel.getByText('Browser verification draft', { exact: true })).toBeVisible();
    await panel.getByRole('button', { name: 'Open staff dashboard' }).click();
    await expect(page).toHaveURL(/\/admin(?:\?dev=1)?$/);
    await expect(page.getByRole('heading', { name: 'Operations overview' })).toBeVisible();
    await page.goto('/admin/foundation');
    const refresh = panel.getByRole('button', { name: 'Refresh drafts' });
    await expect(refresh).toBeEnabled();
    await page.request.post('/api/foundation/v1/auth/sign-out', {
      headers: { 'X-NF-Request': 'foundation', Origin: origin },
    });
    await refresh.click();
    await expect(page).toHaveURL(/reason=expired/);
    await expect(page.getByRole('status').filter({ hasText: 'session has expired' })).toBeVisible();
    await page.getByLabel('Staff email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    const resigning = page.waitForResponse(response => response.url().endsWith('/auth/sign-in/email') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    if ((await resigning).status() === 429) {
      // Parallel workers share Better Auth's local rate-limit bucket.
      await page.waitForTimeout(61_000);
      await page.getByLabel('Password', { exact: true }).fill(password);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    }
    await expect(panel.getByText(`Signed in as ${email}`)).toBeVisible();
    await panel.getByRole('button', { name: 'Sign out of local backend' }).click();
    await expect(page).toHaveURL(/\/admin\/auth(?:\?dev=1)?$/);
    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/admin\/auth\?next=%2Fadmin%2Forders/);
    await expect(page.getByRole('heading', { name: 'Wholesale orders' })).toHaveCount(0);
  } finally {
    await db.$disconnect();
  }
});

test('a forged demo administrator cannot authorize the connected foundation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' })).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('nf.v2.demo_session', JSON.stringify({
    version: 2, isAuthenticated: true, role: 'admin', displayName: 'Demo administrator',
    identifier: 'demo@example.test', staffUserId: 'stf-admin', loggedInAt: new Date().toISOString(),
  })));
  await page.goto('/admin/foundation');
  await expect(page).toHaveURL(/\/admin\/auth\?next=/);
  await expect(page.getByRole('heading', { name: 'Connected foundation' })).toHaveCount(0);
  expect((await page.request.get('/api/foundation/v1/session')).status()).toBe(401);
  expect((await page.request.get('/api/foundation/v1/drafts')).status()).toBe(401);
  expect((await page.request.post('/api/foundation/v1/drafts', {
    headers: { 'X-NF-Request': 'foundation', 'Idempotency-Key': randomUUID() },
    data: { label: 'Unauthorized draft' },
  })).status()).toBe(401);
});

test('a provisioned customer signs in, persists their profile, and signs out', async ({ page }) => {
  test.setTimeout(120000);
  // With no trusted proxy the test browsers share the sign-in rate-limit bucket.
  await page.waitForTimeout(60000);
  const url = databaseUrl();
  expect(decodeURIComponent(new URL(url).pathname)).toBe('/nature_field_test');
  const db = connectDatabase(url);
  const { origin, secret } = authConfig();
  const email = `customer-${randomUUID()}@example.test`;
  const password = randomBytes(24).toString('base64url');
  let userId: string | undefined;
  try {
    const { user } = await createIdentity(db, origin, secret).api.signUpEmail({ body: { email, password, name: 'Browser test' } });
    userId = user.id;
    await db.customerAccess.create({ data: { userId, active: true, displayName: 'Initial customer' } });
    await page.goto('/account/profile');
    await expect(page).toHaveURL(/\/account\/auth\?next=/);
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/\/account\/profile$/);
    await page.getByLabel('Display name').fill('Updated customer');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByRole('status')).toContainText('Profile saved.');
    await page.reload();
    await expect(page.getByLabel('Display name')).toHaveValue('Updated customer');
    expect((await page.request.get('/api/foundation/v1/dashboard')).status()).toBe(403);
    await page.getByRole('navigation', { name: 'Customer account' }).getByRole('link', { name: 'Overview', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back, Updated customer' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page).toHaveURL(/\/account\/auth$/);
    expect((await page.request.get('/api/foundation/v1/customer/profile')).status()).toBe(401);
  } finally {
    if (userId) await db.user.delete({ where: { id: userId } });
    await db.$disconnect();
  }
});

test('staff permission is derived from the connected server, not a demo role', async ({ page }) => {
  test.setTimeout(120000);
  // The local backend shares Better Auth's per-path rate-limit bucket across test browsers.
  await page.waitForTimeout(60000);
  const url = databaseUrl();
  expect(decodeURIComponent(new URL(url).pathname)).toBe('/nature_field_test');
  const db = connectDatabase(url);
  const { origin, secret } = authConfig();
  const auth = createIdentity(db, origin, secret);
  const password = randomBytes(24).toString('base64url');
  const users: string[] = [];
  try {
    const suspendedEmail = `e2e-${randomUUID()}@example.test`;
    const viewerEmail = `e2e-${randomUUID()}@example.test`;
    for (const [email, status, role] of [
      [suspendedEmail, 'suspended', 'admin'],
      [viewerEmail, 'active', 'viewer'],
    ] as const) {
      const { user } = await auth.api.signUpEmail({ body: { email, password, name: 'Browser test' } });
      users.push(user.id);
      await db.staffAccess.create({ data: { userId: user.id, status, role } });
    }
    await page.goto('/admin/auth');
    await page.getByLabel('Staff email').fill(suspendedEmail);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('does not have active staff access');
    await page.getByRole('button', { name: 'Sign out of this account' }).click();
    await page.getByLabel('Staff email').fill(viewerEmail);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Operations overview' })).toBeVisible();
    await page.goto('/admin/foundation');
    await expect(page.getByText('This staff account does not have draft permission.')).toBeVisible();
    await page.evaluate(() => localStorage.setItem('nf.v2.demo_session', JSON.stringify({
      version: 2, isAuthenticated: true, role: 'admin', displayName: 'Demo administrator',
      identifier: 'demo@example.test', staffUserId: 'stf-admin', loggedInAt: new Date().toISOString(),
    })));
    const denied = await page.request.post('/api/foundation/v1/drafts', {
      headers: { 'X-NF-Request': 'foundation', Origin: origin, 'Idempotency-Key': randomUUID() },
      data: { label: 'Denied draft' },
    });
    expect(denied.status()).toBe(403);
    await page.goto('/admin/orders');
    await expect(page.getByRole('heading', { name: 'Wholesale orders' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
  } finally {
    await db.staffAccess.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  }
});

for (const width of [390, 768, 1440]) {
  test(`standalone access boundaries at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const [path, heading, notice] of [
      ['/account/auth', 'Welcome back', 'Sign in with your existing customer account.'],
      ['/account/auth?view=register', 'Create your account', 'Create a customer account to save your cart'],
      ['/account/auth?view=verify', 'Verify your email', 'No verification email has been sent.'],
      ['/account/recover-password', 'Recover your access', 'No recovery email will be sent.'],
      ['/account/recover-password?view=reset', 'Reset your password', 'No password has been changed.'],
      ['/distributor/auth', 'Partner access', 'Sign in with the distributor account provided by Nature Field'],
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.getByText(notice, { exact: false })).toBeVisible();
      await expect(page.getByRole('navigation')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' })).toHaveCount(0);
      if (path === '/distributor/auth') await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
    await page.goto('/admin/auth');
    await expect(page.getByLabel('Staff email')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /register/i })).toHaveCount(0);
    await page.getByLabel('Password', { exact: true }).fill('example');
    await page.getByRole('button', { name: 'Show password' }).press('Enter');
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
    await page.goto('/account/orders?filter=recent');
    await expect(page).toHaveURL(/\/account\/auth\?next=/);
    const next = new URL(page.url()).searchParams.get('next');
    expect(next).toBe('/account/orders?filter=recent');
    await expect(page.getByText('The requested page is not connected yet. Signing in opens your account instead.')).toHaveCount(0);
  });
}
