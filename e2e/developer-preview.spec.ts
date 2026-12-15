import { expect, test } from '@playwright/test';
import path from 'node:path';
import { SCREEN_REGISTRY } from '../src/data/screenRegistry';
import { experiences, inspectionScreens } from '../src/features/developer/screens';
import { isConnectedPreviewPath } from '../src/features/console/paths';

test('floating navigation lists registered screens and opens real routes', async ({ page }) => {
  const launcher = page.getByRole('button', { name: 'Open developer navigation' });
  const panel = page.getByRole('dialog', { name: 'Developer navigation' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(launcher).toHaveCount(0);
  await page.goto('/?dev=1', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('navigation', { name: 'Main storefront navigation' })).toBeVisible();
  await expect(panel).toHaveCount(0);
  await launcher.click();
  const directory = panel.getByRole('navigation', { name: 'Screen directory' });
  const labels = await directory.getByRole('link').allTextContents();
  for (const { id } of SCREEN_REGISTRY) expect(labels.filter(label => label.includes(id))).toHaveLength(1);
  await expect(directory.getByRole('link', { name: /SC-001/ })).toHaveAttribute('aria-current', 'page');
  await panel.getByLabel('Search screens').fill('does not exist');
  await expect(panel.getByRole('status')).toContainText('no screens match');
  await panel.getByLabel('Search screens').fill('SC-033');
  await panel.getByText('Status and access', { exact: true }).click();
  await expect(panel.getByText(/connected wholesale catalogue and bulk cart/)).toBeVisible();
  await panel.getByLabel('Search screens').fill('SC-002');
  await directory.getByRole('link', { name: /SC-002/ }).click();
  await expect(page).toHaveURL(/\/about\?dev=1$/);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  await expect(panel).toHaveCount(0);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await launcher.click();
  await expect(panel).toContainText('Public website · About Us');
  await panel.getByRole('link', { name: 'Exit Developer Mode' }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(launcher).toHaveCount(0);
});

test('role experiences open the connected platform screens and require a real local sign-in', async ({ page }) => {
  const apiRequests: string[] = [];
  await page.route('**/api/**', route => {
    apiRequests.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 401, json: { message: 'Sign in to continue.' } });
  });
  const launcher = page.getByRole('button', { name: 'Open developer navigation' });
  const panel = page.getByRole('dialog', { name: 'Developer navigation' });
  await page.goto('/about?dev=1', { waitUntil: 'domcontentloaded' });
  expect(apiRequests.every(path => path === '/api/foundation/v1/customer/cart')).toBe(true);
  for (const [experience, signIn] of [
    ['Customer portal', '/account/auth'],
    ['Distributor centre', '/distributor/auth'],
    ['Admin console', '/admin/auth'],
  ]) {
    await launcher.click();
    await panel.getByRole('button', { name: experience, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${signIn}\\?.*dev=1`), { timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();
    await expect(panel).toHaveCount(0);
  }
  await launcher.click();
  await expect(panel).toContainText('Connected screen · local development database');
  await panel.getByRole('link', { name: 'Exit Developer Mode' }).click();
  await expect(page).toHaveURL(/\/admin\/auth\?/);
  await expect(launcher).toHaveCount(0);
  expect(apiRequests).toContain('/api/foundation/v1/me/workspaces');
});

const customScreenSelectors: Record<string, string> = {
  'SC-001': 'h1',
  'SC-002': 'h1',
  'SC-003': '#contact-hero-heading',
  'SC-004': 'h1',
  'SC-005': 'h1',
  'SC-006': '#how-it-works h2',
  'SC-007': 'h1',
  'SC-008': 'h1',
  'SC-009': 'h1',
  'SC-011': 'h1',
  'SC-012': 'h1',
  'SC-013': 'h1',
  'SC-014': 'h1',
  'SC-017': 'h1',
  'SC-022': 'h1',
  'SC-028': 'h1',
  'Partner access': 'h1',
  'Staff access': 'h1',
  'Staff foundation': 'h1',
};

for (const [portal, experience] of Object.entries(experiences)) {
  test(`${experience} opens every registered screen from the directory`, async ({ page }) => {
    const errors: string[] = [];
    const apiRequests: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', route => {
      apiRequests.push(route.request().url());
      return route.abort();
    });
    await page.goto('/?dev=1', { waitUntil: 'domcontentloaded' });
    const launcher = page.getByRole('button', { name: 'Open developer navigation' });
    const panel = page.getByRole('dialog', { name: 'Developer navigation' });
    for (const screen of inspectionScreens.filter(candidate => candidate.portal === portal)) {
      await test.step(`${screen.id}: ${screen.name}`, async () => {
        await launcher.click();
        await panel.getByRole('link', {
          name: screen.id.startsWith('SC-') ? `${screen.id} · ${screen.name}` : screen.name, exact: true,
        }).click();
        const target = new URL(screen.target, page.url());
        target.searchParams.set('dev', '1');
        if (isConnectedPreviewPath(target.pathname)) {
          // Connected screens call the real API; with it unavailable they must fail visibly, not crash.
          await expect(page).toHaveURL(/dev=1/);
          await expect(page.locator('main, [role="alert"], h1').first()).toBeVisible();
          await expect(page.getByRole('heading', { name: /Application Recovery|Page not found/i })).toHaveCount(0);
          expect(errors).toEqual([]);
          // Let late requests from the connected screen settle so they are not attributed to the next screen.
          await page.waitForLoadState('networkidle');
          apiRequests.length = 0;
          return;
        }
        await expect(page).toHaveURL(target.href);
        const selector = customScreenSelectors[screen.id] ?? `[data-screen-id="${screen.id}"]`;
        await expect(page.locator(selector).first()).toBeVisible();
        await expect(page.getByRole('heading', { name: /Application Recovery|Page not found/i })).toHaveCount(0);
        if (screen.id === 'SC-017') {
          await expect(page.getByRole('heading', { name: 'Nature Field (12 in 1) Scalp Spray', exact: true })).toBeVisible();
        }
        expect(apiRequests).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

test('wholesale fixture cart adds cartons, persists across reloads and never submits', async ({ page }) => {
  await page.goto('/extensions/wholesale-product/nf-prod-01?dev=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Stage in Bulk Cart' }).click();
  await expect(page).toHaveURL('/extensions/bulk-cart?dev=1');
  await expect(page.getByText('5 cartons', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('complementary').getByText(/\b178,500\b/)).toBeVisible();
  await page.getByRole('button', { name: /Remove carton of/ }).click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('4 cartons', { exact: true })).toBeVisible();
  await expect(page.getByRole('complementary').getByText(/\b154,560\b/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Wholesale submission disabled' })).toBeDisabled();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: /Remove carton of/ }).click();
  await expect(page.getByText('No wholesale cartons staged.')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage))).not.toContain('nf.v2.business_state');
});

for (const width of [390, 768, 1440]) {
  test(`floating controller at ${width}px does not move the application`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/about?dev=1', { waitUntil: 'domcontentloaded' });
    const launcher = page.getByRole('button', { name: 'Open developer navigation' });
    const main = page.locator('main').filter({ has: page.locator('h1') }).last();
    const before = await main.boundingBox();
    await launcher.press('Enter');
    const panel = page.getByRole('dialog', { name: 'Developer navigation' });
    await expect(panel.getByLabel('Search screens')).toBeVisible();
    const bounds = await panel.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect((await main.boundingBox())?.y).toBe(before?.y);
    await page.mouse.click(width - 1, 2);
    await expect(panel).toHaveCount(0);
    await expect(launcher).toBeFocused();
  });
}
