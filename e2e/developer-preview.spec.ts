import { expect, test } from '@playwright/test';
import { SCREEN_REGISTRY } from '../src/data/screenRegistry';

test('the local developer directory supports complete discovery and navigation', async ({ page }) => {
  const inspector = page.getByRole('complementary', { name: 'Developer Mode' });
  await page.goto('/');
  await expect(inspector).toHaveCount(0);
  await page.goto('/?dev=0');
  await expect(inspector).toHaveCount(0);
  await page.goto('/?dev=1');
  await expect(inspector).toContainText('SC-001');
  await page.getByRole('button', { name: 'Open screen directory' }).click();
  const directory = inspector.getByRole('navigation', { name: 'Screen directory' });
  const labels = await directory.getByRole('link').allTextContents();
  for (const { id } of SCREEN_REGISTRY) expect(labels.filter(label => label.includes(id))).toHaveLength(1);
  await expect(directory.getByRole('link', { name: /SC-001/ })).toHaveAttribute('aria-current', 'page');
  await inspector.getByLabel('Filter by experience').selectOption('distributor');
  await expect(directory.getByRole('region', { name: 'Distributor centre' })).toBeVisible();
  await expect(directory.getByRole('region', { name: 'Admin console' })).toHaveCount(0);
  await inspector.getByLabel('Search screens').fill('does not exist');
  await expect(inspector.getByRole('status')).toContainText('no screens match');
  await inspector.getByLabel('Search screens').fill('bulk cart');
  await directory.getByRole('link', { name: /SC-033/ }).click();
  await expect(page).toHaveURL(/\/extensions\/bulk-cart\?dev=1$/);
  await expect(inspector).toContainText(/SC-033.*Preview role:/);
  await expect(page.getByRole('main')).toContainText('Wholesale eligibility');
  await page.reload();
  await expect(inspector).toContainText('SC-033');
  await inspector.getByRole('button', { name: 'Open screen directory' }).click();
  await inspector.getByRole('button', { name: 'Next screen' }).click();
  await expect(page).toHaveURL(/\/distributor\/orders\?dev=1$/);
  await inspector.getByRole('link', { name: 'Exit Developer Mode' }).click();
  await expect(page).toHaveURL(/\/distributor\/auth\?next=/);
  await expect(inspector).toHaveCount(0);
});

test('public navigation preserves inspection; protected routes mount no live actions or private API calls', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
  });
  const inspector = page.getByRole('complementary', { name: 'Developer Mode' });
  await page.goto('/?dev=1');
  await page.getByRole('navigation', { name: 'Main storefront navigation' }).getByRole('button', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about\?dev=1$/);
  await expect(inspector).toContainText('SC-002');
  for (const [path, id] of [
    ['/customer/dashboard', 'SC-023'],
    ['/distributor/dashboard', 'SC-030'],
    ['/admin/dashboard', 'SC-044'],
    ['/admin/foundation', 'Implemented and connected'],
  ]) {
    await page.goto(`${path}?dev=1`);
    await expect(inspector).toContainText(id);
    await expect(page.getByRole('main')).toContainText('No private records');
    await expect(page.getByRole('main').locator('form, button, input')).toHaveCount(0);
  }
  expect(apiRequests).toEqual([]);
  await page.goto('/account/orders');
  await expect(page).toHaveURL(/\/account\/auth\?next=/);
  await expect(inspector).toHaveCount(0);
});

for (const width of [390, 768, 1440]) {
  test(`developer controller at ${width}px does not obscure the inspection shell`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/admin/dashboard?dev=1');
    const inspector = page.getByRole('complementary', { name: 'Developer Mode' });
    await inspector.getByRole('button', { name: 'Open screen directory' }).press('Enter');
    await expect(inspector.getByLabel('Search screens')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const controller = await inspector.boundingBox();
    const main = await page.getByRole('main').boundingBox();
    expect(main!.y).toBeGreaterThanOrEqual(controller!.y + controller!.height);
    await inspector.getByRole('button', { name: 'Minimise directory' }).press('Enter');
    await expect(inspector.getByLabel('Search screens')).toBeHidden();
    await expect(page.getByRole('main')).toContainText('Read-only screen preview');
  });
}
