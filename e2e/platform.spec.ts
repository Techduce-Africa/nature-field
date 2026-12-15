import { randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { authConfig, databaseUrl } from '../server/config';
import { connectDatabase } from '../server/db';
import { createIdentity } from '../server/identity';

// 1x1 PNG; all commercial values below are labelled test data in the dedicated test database.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

async function confirmIn(page: Page, title: RegExp, button: string) {
  const dialog = page.getByRole('dialog', { name: title });
  await dialog.getByRole('button', { name: button, exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

test('a distributor applies, activates, orders in bulk and sees fulfilment; CMS content publishes', async ({ page, browser, baseURL }) => {
  test.setTimeout(240_000);
  const url = databaseUrl();
  expect(decodeURIComponent(new URL(url).pathname)).toBe('/nature_field_test');
  const db = connectDatabase(url);
  const { origin, secret } = authConfig();
  const tag = randomUUID().slice(0, 8).toUpperCase();
  const adminEmail = `e2e-admin-${tag.toLowerCase()}@example.test`;
  const adminPassword = randomBytes(24).toString('base64url');
  const sku = `E2E-${tag}`;
  const productName = `E2E Test Product ${tag}`;
  const tierName = `E2E Test Tier ${tag}`;
  const distributorEmail = `e2e-dist-${tag.toLowerCase()}@example.test`;
  const business = `E2E Test Distributor ${tag}`;
  const articleTitle = `E2E published article ${tag}`;
  const imageName = `e2e-${tag.toLowerCase()}.png`;
  const users: string[] = [];
  try {
    const { user } = await createIdentity(db, origin, secret).api.signUpEmail({ body: { email: adminEmail, password: adminPassword, name: 'E2E admin' } });
    users.push(user.id);
    await db.staffAccess.create({ data: { userId: user.id, role: 'admin', status: 'active' } });

    await page.goto('/admin/media');
    await expect(page).toHaveURL(/\/admin\/auth\?next=%2Fadmin%2Fmedia/);
    await page.getByLabel('Staff email').fill(adminEmail);
    await page.getByLabel('Password', { exact: true }).fill(adminPassword);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Media library' })).toBeVisible();

    await test.step('media uploads accept images and refuse executables', async () => {
      await page.getByLabel('Choose files to upload').setInputFiles([
        { name: imageName, mimeType: 'image/png', buffer: png },
        { name: `e2e-${tag}.exe`, mimeType: 'application/octet-stream', buffer: Buffer.from('MZ fake executable') },
      ]);
      const uploads = page.getByRole('list', { name: 'Uploads' });
      await expect(uploads.getByText('Uploaded')).toHaveCount(1);
      await expect(uploads.getByRole('alert')).toHaveCount(1);
      expect(await db.mediaAsset.count({ where: { fileName: imageName } })).toBe(1);
    });

    await test.step('catalogue product with SKU and received stock', async () => {
      await page.getByRole('navigation', { name: 'Administration' }).getByRole('link', { name: 'Products' }).click();
      await page.getByRole('button', { name: 'New product' }).first().click();
      const drawer = page.getByRole('dialog', { name: /New product|E2E Test Product/ });
      await drawer.getByLabel('Product name').fill(productName);
      for (const width of [1440, 768, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(drawer).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
        if (process.env.NF_PLATFORM_EVIDENCE) {
          mkdirSync(process.env.NF_PLATFORM_EVIDENCE, { recursive: true });
          await page.screenshot({ path: path.join(process.env.NF_PLATFORM_EVIDENCE, `product-editor-${width}.png`) });
        }
      }
      page.once('dialog', dialog => { expect(dialog.message()).toContain('Discard unsaved product changes'); void dialog.dismiss(); });
      await page.keyboard.press('Escape');
      await expect(drawer.getByLabel('Product name')).toHaveValue(productName);
      await page.setViewportSize({ width: 1440, height: 900 });
      await drawer.getByLabel('Status').selectOption('active');
      await drawer.getByLabel('SKU', { exact: true }).fill(sku);
      await drawer.getByLabel('Variant name').fill('Test 500 ml');
      await drawer.getByLabel('Retail price (₦)').fill('1000');
      await drawer.getByRole('button', { name: 'Create product' }).click();
      await expect(drawer).toHaveCount(0);
      await expect(page.getByRole('row').filter({ hasText: productName })).toBeVisible();

      await page.getByRole('navigation', { name: 'Administration' }).getByRole('link', { name: 'Inventory' }).click();
      await page.getByLabel('Search inventory').fill(sku);
      await page.getByRole('row').filter({ hasText: sku }).getByRole('button', { name: 'Update' }).click();
      const modal = page.getByRole('dialog', { name: `Update stock · ${sku}` });
      await modal.getByLabel('Quantity received').fill('100');
      await modal.getByLabel('Reason').fill('E2E test delivery');
      await modal.getByRole('button', { name: 'Record change' }).click();
      await expect(modal).toHaveCount(0);
      await expect.poll(async () => (await db.productVariant.findUnique({ where: { sku } }))?.stockOnHand).toBe(100);
    });

    await test.step('wholesale tier, offer and ordering switch', async () => {
      await page.getByRole('navigation', { name: 'Administration' }).getByRole('link', { name: 'Wholesale rules' }).click();
      await page.getByRole('button', { name: 'New tier' }).click();
      const modal = page.getByRole('dialog', { name: 'New wholesale tier' });
      await modal.getByLabel('Tier name').fill(tierName);
      await modal.getByRole('button', { name: 'Create and add offers' }).click();
      const editor = page.getByRole('dialog', { name: tierName });
      await editor.getByLabel('Filter SKUs').fill(sku);
      await editor.getByRole('checkbox', { name: new RegExp(sku) }).check();
      await editor.getByLabel('Units per pack').fill('6');
      await editor.getByLabel('Minimum packs').fill('2');
      await editor.getByLabel('Price per pack (₦)').fill('5000');
      await expect(editor.getByRole('checkbox', { name: 'Offer active' })).toBeChecked();
      await editor.getByRole('button', { name: 'Save tier' }).click();
      await expect(page.getByText(`${tierName} saved`)).toBeVisible();
      await page.keyboard.press('Escape');

      const toggle = page.getByRole('switch', { name: /Wholesale ordering enabled/ });
      if (await toggle.getAttribute('aria-checked') !== 'true') await toggle.click();
      await page.getByRole('button', { name: 'Save settings' }).click();
      await expect(page.getByText('Wholesale settings saved.')).toBeVisible();
      expect((await db.wholesaleSettings.findFirst())?.enabled).toBe(true);
    });

    const distributorContext = await browser.newContext({ baseURL });
    const dist = await distributorContext.newPage();
    const password = randomBytes(24).toString('base64url');
    let remainingInvitation = '';
    await test.step('applicant submits and tracks a real application', async () => {
      await dist.goto('/distributors/apply');
      await dist.getByLabel('Full name').fill('Test Applicant');
      await dist.getByLabel('Business or trading name').fill(business);
      await dist.getByLabel('Email address').fill(distributorEmail);
      await dist.getByLabel('Phone number').fill('+234 818 000 0000');
      await dist.getByLabel('City', { exact: true }).fill('Ikeja');
      await dist.getByLabel('State or region').fill('Lagos');
      await dist.getByRole('radio', { name: /Individual reseller/ }).check();
      await dist.getByLabel('Government ID type').selectOption('nin');
      await dist.getByLabel('ID number').fill('12345678901');
      await dist.getByRole('checkbox', { name: /I agree to let Nature Field/ }).check();
      await dist.getByRole('button', { name: 'Submit application', exact: true }).click();
      await expect(dist.getByRole('heading', { name: 'Application received' })).toBeVisible();
      await dist.getByLabel('Upload Government-issued photo ID').setInputFiles({
        name: 'e2e-id.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n% e2e sample\n%%EOF\n'),
      });
      await expect(dist.getByTestId('kyc-panel').getByText('e2e-id.pdf')).toBeVisible();
      const applicationReference = (await dist.getByTestId('application-reference').textContent())?.trim() ?? '';
      expect(await db.distributorApplication.count({ where: { reference: applicationReference, status: 'submitted' } })).toBe(1);
      expect(await db.user.count({ where: { email: distributorEmail } })).toBe(0);
      await dist.getByRole('link', { name: 'Track your application' }).click();
      await dist.getByLabel('Application email').fill('different-applicant@example.test');
      await dist.getByRole('button', { name: 'Check status' }).click();
      await expect(dist.getByRole('alert')).toContainText('No application matches those details');
      await dist.getByLabel('Application email').fill(distributorEmail);
      await dist.getByRole('button', { name: 'Check status' }).click();
      await expect(dist.getByText('Your application is awaiting review.', { exact: false })).toBeVisible();
      expect((await dist.request.get('/api/foundation/v1/admin/distributor-applications')).status()).toBe(401);
    });

    await test.step('staff approve the application and the applicant activates their account', async () => {
      await page.getByRole('navigation', { name: 'Administration' }).getByRole('link', { name: 'Distributor applications' }).click();
      await page.getByLabel('Search applications').fill(distributorEmail);
      await page.getByRole('row').filter({ hasText: business }).getByRole('button', { name: 'Review' }).click();
      const drawer = page.getByRole('dialog', { name: `Review ${business}` });
      await drawer.getByRole('button', { name: 'Approve and issue invitation' }).click();
      await expect(drawer.getByRole('alert')).toContainText('Verify the identity check before approving.');
      await drawer.getByRole('link', { name: 'View' }).waitFor();
      await drawer.getByRole('button', { name: 'Accept document' }).click();
      await expect(drawer.getByRole('button', { name: 'Accept document' })).toHaveCount(0);
      await drawer.getByRole('button', { name: 'Mark verified' }).click();
      await expect(drawer.getByLabel('Identity verification').getByText('Verified', { exact: true })).toBeVisible();
      await drawer.getByLabel('Wholesale tier').selectOption({ label: tierName });
      await drawer.getByRole('button', { name: 'Approve and issue invitation' }).click();
      await expect(drawer.getByLabel('Activation link')).toBeVisible();
      const invitation = await drawer.getByLabel('Activation link').inputValue();
      expect(await db.account.count({ where: { user: { email: distributorEmail } } })).toBe(0);
      await dist.getByRole('button', { name: 'Check status' }).click();
      await expect(dist.getByText(/Nature Field has approved your application/)).toBeVisible();
      await dist.goto(invitation);
      await dist.getByLabel('New password', { exact: true }).fill(password);
      await dist.getByLabel('Confirm new password', { exact: true }).fill(password);
      await dist.getByRole('button', { name: 'Accept invitation' }).click();
      await expect(dist.getByRole('status')).toContainText('Your distributor account is activated');
      remainingInvitation = new URL(invitation).hash.slice(1);
      await page.keyboard.press('Escape');
    });

    let reference = '';
    await test.step('distributor signs in, fills a bulk cart and submits', async () => {
      await dist.goto('/distributor/cart');
      await expect(dist).toHaveURL(/\/distributor\/auth\?next=%2Fdistributor%2Fcart/);
      await dist.getByLabel('Email address').fill(distributorEmail);
      await dist.getByLabel('Password', { exact: true }).fill(password);
      await dist.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(dist).toHaveURL(/\/distributor\/cart$/);
      expect((await dist.request.get('/api/foundation/v1/admin/wholesale/orders', { headers: { 'X-NF-Request': 'foundation' } })).status()).toBe(403);
      expect((await dist.request.get('/api/foundation/v1/admin/distributor-applications')).status()).toBe(403);
      expect((await dist.request.post('/api/foundation/v1/distributor-applications/activate', {
        headers: { 'X-NF-Request': 'foundation' }, data: { token: remainingInvitation, password: randomBytes(24).toString('base64url') },
      })).status()).toBe(400);

      await dist.goto('/distributor/wholesale');
      await dist.getByLabel('Search products').fill(sku);
      await dist.getByRole('button', { name: `More packs of ${sku}` }).click();
      await expect(dist.getByLabel(`Packs of ${sku}`, { exact: true })).toHaveValue('2');
      await dist.getByRole('button', { name: `More packs of ${sku}` }).click();
      await expect(dist.getByLabel(`Packs of ${sku}`, { exact: true })).toHaveValue('3');

      await dist.getByRole('button', { name: /^Cart/ }).click();
      await expect(dist.getByRole('heading', { name: 'Bulk cart' })).toBeVisible();
      await expect(dist.getByText(/15,000\.00/).first()).toBeVisible();
      for (const width of [1440, 768, 390]) {
        await dist.setViewportSize({ width, height: 900 });
        expect(await dist.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        if (process.env.NF_PLATFORM_EVIDENCE) {
          await dist.screenshot({ path: path.join(process.env.NF_PLATFORM_EVIDENCE, `wholesale-cart-${width}.png`), fullPage: true });
        }
      }
      await dist.setViewportSize({ width: 1440, height: 900 });
      await dist.getByLabel('Note for Nature Field (optional)').fill('E2E test order');
      await dist.getByRole('button', { name: 'Submit order for review' }).click();
      await confirmIn(dist, /Submit this order/, 'Submit order');
      await expect(dist).toHaveURL(/\/distributor\/orders\/[0-9a-f-]{36}$/);
      reference = (await dist.getByRole('heading', { level: 1 }).textContent())?.trim() ?? '';
      expect(reference).not.toBe('');
      const order = await db.wholesaleOrder.findFirstOrThrow({ where: { reference } });
      expect(order.subtotalMinor).toBe(1_500_000);
      expect(order.totalUnits).toBe(18);
      expect((await db.productVariant.findUnique({ where: { sku } }))?.stockReserved).toBe(18);
    });

    await test.step('admin approves and fulfils the order', async () => {
      await page.getByRole('navigation', { name: 'Administration' }).getByRole('link', { name: 'Wholesale orders' }).click();
      await page.getByLabel('Search orders').fill(reference);
      await page.getByRole('row').filter({ hasText: reference }).click();
      const drawer = page.getByRole('dialog', { name: reference });
      await expect(drawer.getByText('E2E test order')).toBeVisible();
      await drawer.getByRole('button', { name: 'Approve', exact: true }).click();
      await confirmIn(page, new RegExp(`Approve ${reference}`), 'Approve');
      await drawer.getByRole('button', { name: 'Mark fulfilled' }).click();
      await confirmIn(page, new RegExp(`Mark fulfilled ${reference}`), 'Mark fulfilled');
      await expect(drawer.getByRole('button', { name: 'Mark fulfilled' })).toHaveCount(0);
      const variant = await db.productVariant.findUniqueOrThrow({ where: { sku } });
      expect([variant.stockOnHand, variant.stockReserved]).toEqual([82, 0]);

      await dist.goto('/distributor/orders');
      await expect(dist.getByRole('row').filter({ hasText: reference })).toContainText(/Fulfilled/i);
      await distributorContext.close();
    });

    await test.step('block-based article publishes to the public site', async () => {
      await page.keyboard.press('Escape');
      await page.getByRole('navigation', { name: 'Administration' }).getByRole('link', { name: 'Content & blog' }).click();
      await page.getByRole('button', { name: 'New article' }).click();
      await page.getByLabel('Title', { exact: true }).fill(articleTitle);
      await page.getByLabel('Summary').fill('Summary written by the platform E2E test.');
      await page.getByRole('textbox', { name: 'Paragraph' }).fill('This paragraph was **published** from the block editor.');
      await page.getByRole('button', { name: 'Add block' }).click();
      await page.getByRole('menuitem', { name: 'Image' }).click();
      await page.getByRole('button', { name: 'Choose', exact: true }).click();
      const picker = page.getByRole('dialog', { name: 'Choose image file' });
      await picker.getByRole('button', { name: new RegExp(`e2e-${tag.toLowerCase()}`) }).first().click();
      await expect(picker).toHaveCount(0);
      await page.getByRole('tab', { name: 'Preview' }).or(page.getByRole('button', { name: 'Preview' })).first().click();
      await expect(page.getByRole('heading', { name: articleTitle })).toBeVisible();
      await page.getByRole('tab', { name: 'Write' }).or(page.getByRole('button', { name: 'Write' })).first().click();
      await page.getByRole('button', { name: 'Publish now' }).click();
      await expect(page.getByRole('link', { name: 'View live ↗' })).toBeVisible();
      const post = await db.contentPost.findFirstOrThrow({ where: { title: articleTitle } });
      expect(post.status).toBe('published');

      await page.goto('/learn');
      await expect(page.getByText(articleTitle).first()).toBeVisible();
      await page.goto(`/learn/${post.slug}`);
      await expect(page.getByRole('heading', { level: 1, name: articleTitle })).toBeVisible();
      await expect(page.getByText('This paragraph was')).toBeVisible();
      const image = page.locator('article img').first();
      await expect(image).toBeVisible();
      expect(await image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    });
  } finally {
    await db.$disconnect();
  }
});
