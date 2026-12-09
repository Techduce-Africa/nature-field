import { expect, test } from '@playwright/test';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const demoSession = {
  version: 2,
  isAuthenticated: true,
  role: 'admin',
  displayName: 'Demo administrator',
  identifier: 'demo@example.test',
  staffUserId: 'stf-admin',
  loggedInAt: '2026-01-01T00:00:00.000Z',
};

test('production cannot activate the local developer inspector', async ({ page }) => {
  await page.goto('/?dev=1');
  await expect(page.getByRole('complementary', { name: 'Developer Mode' })).toHaveCount(0);
  await page.goto('/account/orders?dev=1');
  await expect(page).toHaveURL(/\/account\/auth\?next=/);
  await expect(page.getByText('Read-only screen preview')).toHaveCount(0);
});

test('the production bundle excludes demo authority controls and adapters', async () => {
  const assetDir = path.resolve('dist', 'assets');
  const assets = (await readdir(assetDir)).filter(file => file.endsWith('.js'));
  expect(assets.length).toBeGreaterThan(0);
  const bundle = (await Promise.all(assets.map(file => readFile(path.join(assetDir, file), 'utf8')))).join('\n');
  for (const text of [
    'Open Demo Controls and Role Switcher',
    'Demo Authentication Mode',
    'Switch to Super Admin (Demo)',
    'Demo Mode requires any non-empty',
    'Simulated service communication error triggered',
    'Local read-only inspection',
  ]) expect(bundle).not.toContain(text);
});

for (const width of [390, 768, 1440]) {
  test(`production storefront and access pages at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(session => {
      localStorage.setItem('nf.v2.demo_session', JSON.stringify(session));
    }, demoSession);

    for (const [url, heading, screenshot] of [
      ['/', '', 'storefront'],
      ['/account/auth', 'Welcome back', 'customer-access'],
      ['/distributor/auth', 'Partner access', 'distributor-access'],
      ['/admin/auth', 'Welcome back', 'staff-access'],
    ] as const) {
      await page.goto(url);
      if (heading) await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      else {
        await expect(page.getByRole('navigation', { name: 'Main storefront navigation' }))
          .toHaveCount(width >= 1024 ? 1 : 0);
        await expect(page.getByText('Online ordering is not available.', { exact: false })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Shopping bag with 0 items' })).toBeVisible();
        await expect(page.getByLabel('Newsletter email address')).toHaveCount(0);
      }
      await expect(page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' })).toHaveCount(0);
      await expect(page.getByLabel(/Active Persona/)).toHaveCount(0);
      await expect(page.getByText('Super Admin', { exact: true })).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      if (process.env.NF_SLICE3_SCREENSHOTS && width !== 768) {
        await page.locator('img[loading="lazy"]').evaluateAll(images => {
          for (const image of images) image.setAttribute('loading', 'eager');
        });
        await page.evaluate(async () => {
          await Promise.all(Array.from(document.images, image => image.decode().catch(() => undefined)));
        });
        await page.screenshot({
          path: path.join(process.env.NF_SLICE3_SCREENSHOTS, `slice3-${screenshot}-${width}.png`),
          fullPage: true,
        });
      }
    }

    if (width < 1024) {
      await page.goto('/');
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      await expect(page.getByRole('button', { name: '60-Screen Register' })).toHaveCount(0);
    }
  });
}

test('forged demo roles cannot enter protected routes or submit simulated transactions', async ({ page }) => {
  await page.route('**/api/foundation/v1/session', route => route.fulfill({
    status: 401,
    contentType: 'application/json',
    body: JSON.stringify({ code: 'SIGN_IN_REQUIRED', message: 'Sign in to continue.' }),
  }));

  for (const [role, route, destination] of [
    ['customer', '/account/orders?filter=recent', '/account/auth'],
    ['approved_distributor', '/distributor/orders', '/distributor/auth'],
    ['admin', '/admin/foundation', '/admin/auth'],
  ] as const) {
    await page.goto('/');
    await page.evaluate(session => {
      localStorage.setItem('nf.v2.demo_session', JSON.stringify(session));
    }, { ...demoSession, role });
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp(`${destination.replace(/\//g, '\\/')}\\?next=`));
    await expect(page.getByRole('navigation')).toHaveCount(0);
  }

  for (const route of ['/admin', '/admin/orders', '/admin/users-roles', '/admin/kyc-review']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: 'Console access unavailable' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Super Admin|Demo Controls/i })).toHaveCount(0);
  }
  for (const [route, heading] of [
    ['/cart', 'Shopping is unavailable'],
    ['/checkout', 'Shopping is unavailable'],
    ['/checkout/confirmation/fake', 'Shopping is unavailable'],
    ['/checkout//confirmation/fake', 'Shopping is unavailable'],
    ['/contact', 'Contact service is unavailable'],
    ['/distributors/apply', 'Distributor applications are unavailable'],
    ['/distributor/application-status?reference=anything', 'Distributor applications are unavailable'],
    ['/extensions/wholesale-shop', 'Page unavailable'],
    ['/screen-map', 'Page unavailable'],
  ] as const) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await expect(page.getByRole('button', { name: /Place order|Submit enquiry|Submit application|Super Admin/i })).toHaveCount(0);
  }
  await page.goto('/shop');
  await page.getByRole('button', { name: /^Add .+ to cart$/ }).first().click();
  await expect(page.getByText('Shopping is unavailable', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Shopping bag with 0 items' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('nf.v2.business_state'))).toBeNull();
});
