import { expect, test } from '@playwright/test';
import path from 'node:path';
import { SCREEN_REGISTRY } from '../src/data/screenRegistry';
import { experiences, inspectionScreens } from '../src/features/developer/screens';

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
  await expect(panel.getByText(/Wholesale eligibility/)).toBeVisible();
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

test('switches directly into real role dashboards and restores connected access on exit', async ({ page }) => {
  const apiRequests: string[] = [];
  await page.route('**/api/**', route => {
    apiRequests.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 401, json: { message: 'Sign in to continue.' } });
  });
  const launcher = page.getByRole('button', { name: 'Open developer navigation' });
  const panel = page.getByRole('dialog', { name: 'Developer navigation' });
  await page.goto('/?dev=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('navigation', { name: 'Main storefront navigation' }).getByRole('button', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about\?dev=1$/);
  for (const [experience, path, screen] of [
    ['Customer portal', '/account', 'SC-023'],
    ['Distributor centre', '/distributor', 'SC-030'],
    ['Admin console', '/admin', 'SC-044'],
  ]) {
    await launcher.click();
    await panel.getByRole('button', { name: experience, exact: true }).click();
    await expect(page.locator(`[data-screen-id="${screen}"]`)).toBeVisible();
    await expect(page).toHaveURL(`${path}?dev=1`);
    await expect(panel).toHaveCount(0);
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-screen-id="SC-044"]')).toBeVisible();
  expect(apiRequests).toEqual([]);
  await launcher.click();
  await panel.getByRole('link', { name: 'Exit Developer Mode' }).click();
  await expect(page).toHaveURL(/\/admin\/auth\?/);
  await expect(launcher).toHaveCount(0);
  expect(apiRequests).toContain('/api/foundation/v1/dashboard');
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
        await expect(page).toHaveURL(target.href);
        const selector = customScreenSelectors[screen.id] ?? `[data-screen-id="${screen.id}"]`;
        await expect(page.locator(selector).first()).toBeVisible();
        await expect(page.getByRole('heading', { name: /Application Recovery|Page not found/i })).toHaveCount(0);
        if (screen.id === 'Staff foundation') {
          await expect(page.getByRole('heading', { name: 'Connected workspace excluded from simulation' })).toBeVisible();
        }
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

test('profile fixture writes can fail, retry and survive reload without touching ordinary storage', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
  });
  await page.goto('/account/profile?dev=1', { waitUntil: 'domcontentloaded' });
  const name = page.getByLabel('Full Name');
  await name.fill('Sample Preview Customer');
  await page.getByRole('button', { name: 'Open developer navigation' }).click();
  await page.getByRole('button', { name: 'Fail next fixture write' }).click();
  await page.getByRole('button', { name: 'Close developer navigation' }).click();
  const save = page.getByRole('button', { name: 'Save Profile Changes' });
  await save.click();
  await expect(page.getByText(/Simulated service communication error/).first()).toBeVisible();
  await save.click();
  await expect(page.getByText('Profile details saved', { exact: true })).toBeVisible();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(name).toHaveValue('Sample Preview Customer');
  expect(apiRequests).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage))).not.toContain('nf.v2.business_state');
});

test('admin product and inventory edits persist only in Developer Mode preview storage', async ({ page }) => {
  const apiRequests: string[] = [];
  await page.route('**/api/**', route => {
    apiRequests.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 401, json: { message: 'Sign in to continue.' } });
  });
  await page.goto('/?dev=1', { waitUntil: 'domcontentloaded' });
  const launcher = page.getByRole('button', { name: 'Open developer navigation' });
  const panel = page.getByRole('dialog', { name: 'Developer navigation' });
  await launcher.click();
  await panel.getByRole('button', { name: 'Admin console', exact: true }).click();
  await expect(page.locator('[data-screen-id="SC-044"]')).toBeVisible();
  await page.goto('/admin/products?dev=1', { waitUntil: 'domcontentloaded' });

  const search = page.getByRole('searchbox', { name: 'Search catalogue records' });
  await search.fill('0017');
  await page.getByRole('button', { name: /Nature Field Shampoo/ }).click();
  await page.getByLabel('Catalogue category filter').selectOption('Hair Cream');
  await expect(page.getByText('No product records match these filters.')).toBeVisible();
  await page.getByLabel('Catalogue category filter').selectOption('all');
  await page.getByLabel('Catalogue visibility filter').selectOption('draft');
  await expect(page.getByText('No product records match these filters.')).toBeVisible();
  await page.getByLabel('Catalogue visibility filter').selectOption('visible');
  await expect(page.getByRole('button', { name: /Nature Field Shampoo/ })).toBeVisible();
  await page.getByLabel('Catalogue visibility filter').selectOption('all');
  const workspace = page.getByRole('region', { name: 'Selected product workspace' });
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 780 });
    await workspace.getByRole('button', { name: 'Edit Product' }).click();
    const editor = page.getByRole('dialog', { name: /Edit product/ });
    await expect(editor.getByRole('tab', { name: 'Basic information' })).toHaveAttribute('aria-selected', 'true');
    await expect(editor.getByRole('tab', { name: 'Media' })).toBeVisible();
    await expect(editor.getByRole('tab', { name: 'Categories' })).toBeVisible();
    await expect(editor.getByRole('tab', { name: 'Attributes & variants' })).toBeVisible();
    await expect(editor.getByRole('tab', { name: 'SKU' })).toBeVisible();
    await expect(editor.getByRole('tab', { name: 'Pricing' })).toBeVisible();
    await expect(editor.getByRole('tab', { name: 'Inventory' })).toBeVisible();
    await expect(editor.getByRole('tab', { name: 'Publishing' })).toBeVisible();
    expect(await page.locator('[data-modal-header="sticky"]').evaluate((element) => getComputedStyle(element).position)).toBe('sticky');
    expect(await page.locator('[data-modal-footer="sticky"]').evaluate((element) => getComputedStyle(element).position)).toBe('sticky');
    expect(await page.locator('[data-modal-scroll="true"]').evaluate((element) => getComputedStyle(element).overflowY)).toBe('auto');
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    const productName = editor.getByLabel('Product name');
    await productName.fill('   ');
    await editor.getByRole('button', { name: 'Save Changes' }).click();
    await expect(editor.getByText('Enter a product name.')).toBeVisible();
    await productName.fill(`Nature Field Shampoo preview ${width}`);

    if (width === 768) {
      await editor.getByRole('tab', { name: 'SKU' }).click();
      await editor.getByRole('textbox', { name: 'SKU' }).fill('0003-5');
      await editor.getByRole('button', { name: 'Save Changes' }).click();
      await expect(editor.getByText('SKU must be unique across the preview catalogue.')).toBeVisible();
      await editor.getByRole('textbox', { name: 'SKU' }).fill('0017');
      await editor.getByRole('tab', { name: 'Pricing' }).click();
      await editor.getByLabel('Illustrative unit price (NGN)').fill('499');
      await editor.getByRole('button', { name: 'Save Changes' }).click();
      await expect(editor.getByText(/whole-number illustrative price of at least ₦500/)).toBeVisible();
      await editor.getByLabel('Illustrative unit price (NGN)').fill('2000');
    }

    await editor.getByRole('button', { name: 'Save Changes' }).click();
    await expect(editor.getByRole('status')).toContainText('Changes saved to this tab-local development preview');
    if (process.env.NF_PRODUCT_SCREENSHOTS) {
      await page.screenshot({
        path: path.join(process.env.NF_PRODUCT_SCREENSHOTS, `admin-product-editor-${width}.png`),
      });
    }
    await editor.getByRole('tab', { name: 'Basic information' }).click();
    await editor.getByLabel('Product description').fill(`Unsaved close protection at ${width}px.`);
    await editor.getByLabel('Close modal').click();
    await expect(editor.getByRole('alert')).toContainText('You have unsaved changes.');
    await editor.getByRole('button', { name: 'Keep editing' }).click();
    await editor.getByRole('button', { name: 'Cancel' }).click();
    await editor.getByRole('button', { name: 'Discard changes' }).click();
    await expect(editor).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
  }

  await search.fill('');
  await page.getByRole('button', { name: 'Create preview draft' }).click();
  const createDialog = page.getByRole('dialog', { name: 'Create product preview draft' });
  await createDialog.getByLabel('Product name').fill('Developer preview catalogue item');
  await createDialog.getByLabel('Short description').fill('Isolated preview record.');
  await createDialog.getByLabel('Product description').fill('Used to verify the simulated admin workspace.');
  await createDialog.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Preview draft', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add SKU' }).click();
  const skuDialog = page.getByRole('dialog', { name: /Edit product · Developer preview catalogue item/ });
  await skuDialog.getByLabel('Variant label').fill('Preview size');
  await skuDialog.getByLabel('Size or format').fill('100 ml');
  await skuDialog.getByRole('tab', { name: 'SKU' }).click();
  await skuDialog.getByRole('textbox', { name: 'SKU' }).fill('DEV-PREVIEW-001');
  await skuDialog.getByRole('tab', { name: 'Pricing' }).click();
  await skuDialog.getByLabel('Illustrative unit price (NGN)').fill('500');
  await skuDialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(skuDialog.getByRole('status')).toContainText('Changes saved to this tab-local development preview');
  await skuDialog.getByLabel('Close modal').click();
  await expect(page.getByText('DEV-PREVIEW-001')).toBeVisible();

  await page.getByRole('button', { name: 'Inventory & order links' }).click();
  const row = page.locator('button[aria-pressed]').filter({ hasText: 'DEV-PREVIEW-001' });
  await row.click();
  await page.getByLabel('Change in units (+ / −)').fill('2');
  await page.getByLabel('Reason').fill('Developer preview verification');
  await page.getByRole('button', { name: 'Record preview change' }).click();
  await expect(page.getByRole('status')).toContainText('Preview movement recorded');
  await expect(page.getByRole('region', { name: 'Preview movement history' }))
    .toContainText('Developer preview verification');
  expect(apiRequests).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('nf.v2.business_state'))).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem('nf.preview.nf.v2.business_state'))).not.toBeNull();

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Inventory & order links' }).click();
  await page.getByRole('searchbox', { name: 'Search inventory SKUs' }).fill('DEV-PREVIEW-001');
  await page.locator('button[aria-pressed]').filter({ hasText: 'DEV-PREVIEW-001' }).click();
  await expect(page.getByRole('complementary', { name: 'Selected SKU inventory detail' })).toContainText('2');
  await expect(page.getByRole('region', { name: 'Preview movement history' }))
    .toContainText('Developer preview verification');

  await launcher.click();
  await panel.getByRole('link', { name: 'Exit Developer Mode' }).click();
  await expect(page.getByRole('heading', { name: 'Console access unavailable' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Return to sign in' })).toHaveAttribute('href', '/admin/auth');
  await expect(launcher).toHaveCount(0);
});

test('elevated dashboards keep role-specific actions readable and usable across viewport sizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const dashboards = [
    { route: '/account', heading: 'Recent orders', chart: 'Order activity over time', action: 'View my orders', destination: '/account/orders' },
    { route: '/distributor', heading: 'Wholesale catalogue', chart: 'Own-purchase activity', action: 'Browse wholesale', destination: '/extensions/wholesale-shop' },
    { route: '/admin', heading: 'Priority Exception Triage Queue', chart: 'Recorded order activity by channel', action: 'Open order queue', destination: '/admin/orders' },
  ];
  for (const { route, heading, chart, action, destination } of dashboards) {
    await test.step(route, async () => {
      await page.goto(`${route}?dev=1`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      for (const width of [390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      }
      const trend = page.getByRole('region', { name: chart, exact: true });
      const period = trend.getByRole('button', { name: '7D' });
      await period.press('Enter');
      await expect(period).toHaveAttribute('aria-pressed', 'true');
      const point = trend.getByRole('group', { name: `${chart} data points` }).getByRole('button').first();
      await point.press('Enter');
      await expect(point).toHaveAttribute('aria-pressed', 'true');
      await expect(trend.getByRole('status')).toContainText(/₦[\d,]+/);

      const button = page.getByRole('button', { name: action, exact: true });
      await button.focus();
      await expect(button).toBeFocused();
      const contrast = () => button.evaluate(element => {
        const style = getComputedStyle(element);
        const luminance = (color: string) => {
          const rgb = color.match(/\d+/g)?.slice(0, 3).map(Number);
          if (!rgb || rgb.length !== 3 || !color.startsWith('rgb(')) throw new Error(`Expected opaque RGB: ${color}`);
          const channels = rgb.map(value => {
            const srgb = value / 255;
            return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
        };
        const foreground = luminance(style.color);
        const background = luminance(style.backgroundColor);
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      });
      await expect.poll(contrast).toBeGreaterThanOrEqual(4.5);
      await button.hover();
      await expect.poll(contrast).toBeGreaterThanOrEqual(4.5);
      await button.press('Enter');
      await expect(page).toHaveURL(`${destination}?dev=1`);
    });
  }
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
