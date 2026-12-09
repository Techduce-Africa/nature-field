import { expect, test } from '@playwright/test';
import { SCREEN_REGISTRY } from '../src/data/screenRegistry';

test('floating navigation lists registered screens and opens real routes', async ({ page }) => {
  const launcher = page.getByRole('button', { name: 'Open developer navigation' });
  const panel = page.getByRole('dialog', { name: 'Developer navigation' });
  await page.goto('/');
  await expect(launcher).toHaveCount(0);
  await page.goto('/?dev=1');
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
  await expect(panel.getByText(/Wholesale eligibility/)).toBeVisible();
  await panel.getByLabel('Search screens').fill('SC-002');
  await directory.getByRole('link', { name: /SC-002/ }).click();
  await expect(page).toHaveURL(/\/about\?dev=1$/);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  await expect(panel).toHaveCount(0);
  await page.reload();
  await launcher.click();
  await expect(panel).toContainText('Public website · About Us');
  await panel.getByRole('link', { name: 'Exit Developer Mode' }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(launcher).toHaveCount(0);
});

test('experience switching preserves the query and uses real access checks', async ({ page }) => {
  // The isolated Vite server has no database dependency; staging separately exercises the real 401 and sign-in.
  await page.route('**/api/foundation/v1/dashboard', route => route.fulfill({
    status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Sign in to continue.' }),
  }));
  await page.route('**/api/foundation/v1/session', route => route.fulfill({ status: 401 }));
  await page.route('**/api/foundation/v1/customer/profile', route => route.fulfill({ status: 401 }));
  const launcher = page.getByRole('button', { name: 'Open developer navigation' });
  const panel = page.getByRole('dialog', { name: 'Developer navigation' });
  await page.goto('/?dev=1');
  await page.getByRole('navigation', { name: 'Main storefront navigation' }).getByRole('button', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about\?dev=1$/);
  for (const [experience, path, heading, target] of [
    ['Customer portal', '/account/auth', 'Welcome back', '/account'],
    ['Distributor centre', '/distributor/auth', 'Partner access', '/distributor'],
    ['Admin console', '/admin/auth', 'Welcome back', '/admin'],
  ]) {
    await launcher.click();
    await panel.getByRole('button', { name: experience, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname).toBe(path);
    expect(url.searchParams.get('dev')).toBe('1');
    expect(url.searchParams.get('next')).toBe(target);
    await expect(panel).toHaveCount(0);
  }
  await page.getByRole('link', { name: 'Back to shop' }).click();
  await expect(page).toHaveURL(/\/\?dev=1$/);
});

for (const width of [390, 768, 1440]) {
  test(`floating controller at ${width}px does not move the application`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/about?dev=1');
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
