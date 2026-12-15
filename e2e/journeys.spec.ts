import { randomBytes, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { authConfig, databaseUrl } from '../server/config';
import { connectDatabase } from '../server/db';
import { createIdentity } from '../server/identity';

test('customer shops, checks out, receives staff fulfilment and support; responsive sidebar preserves the journey', async ({ page, browser, baseURL }) => {
  test.setTimeout(180_000);
  expect(new URL(databaseUrl()).pathname).toBe('/nature_field_test');
  const db = connectDatabase(databaseUrl());
  const { origin, secret } = authConfig();
  const tag = randomUUID().slice(0, 8);
  const email = `retail-e2e-${tag}@example.test`;
  const password = randomBytes(24).toString('base64url');
  let customerId: string | undefined;
  let productId: string | undefined;
  const previous = await db.retailSettings.findUnique({ where: { id: 1 } });
  const { id: profileId, ...previousProfile } = await db.businessProfile.findUniqueOrThrow({ where: { id: 1 } });
  const adminContext = await browser.newContext({ baseURL });
  const staff = await adminContext.newPage();
  try {
    const auth = createIdentity(db, origin, secret);
    const { user } = await auth.api.signUpEmail({ body: { email: `retail-staff-${tag}@example.test`, password, name: 'Retail E2E administrator' } });
    await db.staffAccess.create({ data: { userId: user.id, role: 'admin', status: 'active' } });
    await staff.goto('/admin/auth');
    await staff.getByLabel('Staff email').fill(user.email);
    await staff.getByLabel('Password', { exact: true }).fill(password);
    const signingIn = staff.waitForResponse(response => response.url().endsWith('/auth/sign-in/email') && response.request().method() === 'POST');
    await staff.getByRole('button', { name: 'Sign in', exact: true }).click();
    if ((await signingIn).status() === 429) {
      // Local tests share Better Auth's per-path bucket when no trusted client IP is configured.
      await expect(staff.getByRole('alert')).toContainText('Too many sign-in attempts');
      await staff.waitForTimeout(61_000);
      await staff.getByLabel('Password', { exact: true }).fill(password);
      await staff.getByRole('button', { name: 'Sign in', exact: true }).click();
    }
    await expect(staff.getByRole('heading', { name: 'Operations overview' })).toBeVisible();
    const headers = { 'X-NF-Request': 'foundation', Origin: origin };
    const created = await staff.request.post('/api/foundation/v1/admin/products', { headers, data: {
      name: `Retail E2E product ${tag}`, slug: `retail-e2e-${tag}`, description: 'E2E only', category: 'E2E', status: 'active', mediaIds: [],
      variants: [{ sku: `RETAIL-${tag}`, name: '250ml', retailPriceMinor: 100000, lowStockAt: 3, active: true }],
    } });
    expect(created.status()).toBe(201);
    productId = (await created.json()).id;
    const variant = await db.productVariant.findFirstOrThrow({ where: { productId } });
    expect((await staff.request.post(`/api/foundation/v1/admin/variants/${variant.id}/stock`, { headers, data: { type: 'receive', quantity: 20, reason: 'E2E stock receipt' } })).status()).toBe(201);
    await staff.getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(staff.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
    await staff.getByLabel('Business name', { exact: true }).fill(`Nature Field QA ${tag}`);
    await staff.getByRole('button', { name: 'Save business profile' }).click();
    await expect(staff.getByText('Business profile saved.')).toBeVisible();
    await staff.reload();
    await expect(staff.getByLabel('Business name', { exact: true })).toHaveValue(`Nature Field QA ${tag}`);
    await staff.getByRole('tab', { name: 'Other controls' }).click();
    await staff.getByRole('button', { name: 'Open retail checkout' }).click();
    await expect(staff.getByRole('heading', { name: 'Store settings' })).toBeVisible();
    const ordering = staff.getByRole('switch', { name: 'Online ordering enabled', exact: true });
    if (await ordering.getAttribute('aria-checked') !== 'true') await ordering.click();
    const cod = staff.getByRole('switch', { name: 'Pay on delivery enabled', exact: true });
    if (await cod.getAttribute('aria-checked') !== 'true') await cod.click();
    await staff.getByLabel('Flat delivery fee (₦)', { exact: true }).fill('300');
    await staff.getByRole('button', { name: 'Save store settings' }).click();
    await expect(staff.getByText('Store settings saved.')).toBeVisible();

    await page.goto('/account/auth?view=register');
    await page.getByLabel('Full name', { exact: true }).fill('Retail E2E Customer');
    await page.getByLabel('Email address', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password', { exact: true }).fill(password);
    await page.getByRole('checkbox').first().check();
    await page.getByRole('button', { name: /Create account/i }).click();
    const welcome = page.getByRole('heading', { name: 'Welcome back, Retail E2E Customer' });
    const limited = page.getByRole('alert').filter({ hasText: /Too many/i });
    await expect(welcome.or(limited)).toBeVisible();
    if (await limited.isVisible()) {
      // Parallel workers share Better Auth's local rate-limit bucket; wait for the window and finish the same journey.
      await page.waitForTimeout(61_000);
      if (await db.user.count({ where: { email } })) {
        await page.goto('/account/auth');
        await page.getByLabel('Email address', { exact: true }).fill(email);
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      } else await page.getByRole('button', { name: /Create account/i }).click();
    }
    await expect(welcome).toBeVisible();
    customerId = (await db.user.findUniqueOrThrow({ where: { email } })).id;
    const nav = page.getByRole('navigation', { name: 'Customer account' });
    await expect(page.getByRole('complementary', { name: 'Workspace sidebar' })).toBeVisible();
    const box = await page.getByRole('complementary', { name: 'Workspace sidebar' }).boundingBox();
    expect(box?.x).toBe(0);
    expect(box?.width).toBe(256);
    await page.goto('/shop');
    await expect(page.getByRole('heading', { name: 'Natural care, thoughtfully made' })).toBeVisible();
    await page.getByLabel('Filter shop products', { exact: true }).fill(tag);
    await page.getByRole('button', { name: `Retail E2E product ${tag}`, exact: true }).first().click();
    await expect(page.getByRole('heading', { name: `Retail E2E product ${tag}`, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Add to Shopping Bag', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Shopping bag with 1 item', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Shopping bag with 1 item', exact: true }).click();
    await page.getByRole('button', { name: 'New address', exact: true }).click();
    const address = page.getByRole('dialog', { name: 'New address' });
    await address.getByLabel('Recipient name').fill('Retail E2E Customer');
    await address.getByLabel('Phone', { exact: true }).fill('+234 800 000 0000');
    await address.getByLabel('Address line 1', { exact: true }).fill('12 E2E Test Road');
    await address.getByLabel('City', { exact: true }).fill('Ikeja');
    await address.getByLabel('State', { exact: true }).fill('Lagos');
    await address.getByRole('button', { name: 'Save address' }).click();
    await expect(address).toHaveCount(0);
    await page.getByRole('radio', { name: /Pay on delivery/ }).check();
    await page.getByRole('button', { name: 'Place order', exact: true }).click();
    await expect(page).toHaveURL(/\/account\/orders\/[0-9a-f-]{36}$/);
    const id = page.url().split('/').pop()!;
    const order = await db.retailOrder.findUniqueOrThrow({ where: { id } });
    expect(order.totalMinor).toBe(130000);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variant.id } })).stockReserved).toBe(1);

    await staff.goto('/admin/retail-orders');
    await staff.getByRole('button', { name: order.reference, exact: true }).click();
    const drawer = staff.getByRole('dialog', { name: order.reference });
    await drawer.getByRole('button', { name: 'Being prepared', exact: true }).click();
    await expect(drawer.getByText('Being prepared', { exact: true }).first()).toBeVisible();
    await drawer.getByLabel('Tracking number', { exact: true }).fill('E2E-TRACKING');
    await drawer.getByRole('button', { name: 'Shipped', exact: true }).click();
    await expect.poll(async () => (await db.retailOrder.findUniqueOrThrow({ where: { id } })).status).toBe('shipped');
    staff.once('dialog', dialog => void dialog.accept());
    await drawer.getByRole('button', { name: 'Confirm payment received', exact: true }).click();
    await expect.poll(async () => (await db.retailOrder.findUniqueOrThrow({ where: { id } })).paymentStatus).toBe('paid');
    await drawer.getByRole('button', { name: 'Delivered', exact: true }).click();
    await expect.poll(async () => (await db.retailOrder.findUniqueOrThrow({ where: { id } })).status).toBe('delivered');
    await page.reload();
    await expect(page.getByText('E2E-TRACKING', { exact: true })).toBeVisible();
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variant.id } })).stockOnHand).toBe(19);
    await nav.getByRole('link', { name: 'Support', exact: true }).click();
    await page.getByRole('button', { name: 'New request', exact: true }).first().click();
    const support = page.getByRole('dialog', { name: 'New support request' });
    await support.getByLabel('Subject', { exact: true }).fill(`E2E support ${tag}`);
    await support.getByLabel('How can we help?').fill('Please confirm this order is delivered.');
    await support.getByRole('button', { name: 'Send request', exact: true }).click();
    await expect(page.getByRole('dialog', { name: `E2E support ${tag}` })).toBeVisible();
    await staff.goto('/admin/support');
    await staff.getByRole('button', { name: `E2E support ${tag}`, exact: true }).click();
    const conversation = staff.getByRole('dialog', { name: `E2E support ${tag}` });
    await conversation.getByLabel('Reply to customer / distributor').fill('Your delivery is complete. Thank you!');
    await conversation.getByRole('button', { name: 'Send reply', exact: true }).click();
    await expect(conversation.getByText('Your delivery is complete. Thank you!', { exact: true })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: new RegExp(`E2E support ${tag}`) }).click();
    await expect(page.getByText('Your delivery is complete. Thank you!', { exact: true })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
    for (const width of [768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
      const mobile = page.getByRole('dialog', { name: 'Workspace navigation' });
      await expect(mobile).toBeVisible();
      await mobile.getByRole('link', { name: 'Overview', exact: true }).click();
      await expect(mobile).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Workspace navigation' })).toHaveCount(0);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await nav.getByRole('link', { name: /^Notifications/ }).click();
    await page.getByRole('button', { name: 'Mark all read', exact: true }).click();
    await expect(nav.getByRole('link', { name: 'Notifications', exact: true })).toBeVisible();
    expect(await db.notification.count({ where: { userId: customerId, readAt: null } })).toBe(0);
  } finally {
    await adminContext.close();
    if (customerId) {
      const orders = await db.retailOrder.findMany({ where: { customerId }, select: { id: true } });
      await db.payment.deleteMany({ where: { orderId: { in: orders.map(o => o.id) } } });
      await db.retailOrder.deleteMany({ where: { customerId } });
      await db.user.delete({ where: { id: customerId } });
    }
    if (productId) await db.product.delete({ where: { id: productId } });
    if (previous) await db.retailSettings.update({ where: { id: 1 }, data: previous });
    else await db.retailSettings.deleteMany({ where: { id: 1 } });
    await db.businessProfile.update({ where: { id: profileId }, data: previousProfile });
    await db.$disconnect();
  }
});
