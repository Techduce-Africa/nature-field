import { expect, test } from '@playwright/test';
import { readdir, readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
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

const publicRoutes = [
  '/',
  '/about',
  '/contact',
  '/help',
  '/distributors',
  '/distributors/how-it-works',
  '/distributors/faq',
  '/distributors/apply',
  '/learn',
  '/learn/moisture-retention-loc-guide',
  '/policies/shipping',
  '/policies/returns',
  '/policies/privacy',
  '/policies/terms',
  '/shop',
  '/shop/category/Organic',
  '/shop/category/Hair%20Shampoo',
  '/product/nature-field-shampoo',
  '/search',
  '/cart',
  '/checkout',
  '/checkout/confirmation/NF-DEMO-UNAVAILABLE',
  '/account/auth',
  '/account/auth?view=register',
  '/account/auth?view=verify',
  '/account/recover-password',
  '/account/recover-password?view=reset&token=demo',
  '/distributor/auth',
  '/distributor/auth?view=invite',
  '/distributor/application-status?reference=NF-DEMO',
  '/admin/auth',
];

async function stubUnavailableSession(page: import('@playwright/test').Page) {
  for (const endpoint of ['/me/workspaces', '/customer/overview', '/customer/profile', '/customer/cart']) await page.route(`**/api/foundation/v1${endpoint}`, route =>
    route.fulfill({ status: 401, json: { code: 'SIGN_IN_REQUIRED', message: 'Sign in to continue.' } }));
  for (const endpoint of ['/catalogue/products', '/shop/settings', '/shop/products/*', '/customer/register']) await page.route(`**/api/foundation/v1${endpoint}`, route =>
    route.fulfill({ status: 503, json: { message: 'Application service unavailable.' } }));
  await page.route('**/api/foundation/v1/session', route => route.fulfill({
    status: 401,
    contentType: 'application/json',
    body: JSON.stringify({ code: 'SIGN_IN_REQUIRED', message: 'Sign in to continue.' }),
  }));
  // The preview server has no backend; mirror an empty published CMS.
  await page.route('**/api/foundation/v1/content/posts**', route => route.fulfill(
    new URL(route.request().url()).pathname.endsWith('/content/posts')
      ? { status: 200, contentType: 'application/json', body: JSON.stringify({ posts: [] }) }
      : { status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'NOT_FOUND', message: 'Not found.' }) },
  ));
}

test('production cannot activate the local developer inspector', async ({ page }) => {
  await page.goto('/?dev=1');
  await expect(page.getByRole('button', { name: 'Open developer navigation' })).toHaveCount(0);
  await page.goto('/account/orders?dev=1');
  await expect(page).toHaveURL(/\/account\/auth\?next=/);
  await expect(page.getByText('Read-only screen preview')).toHaveCount(0);
});

test('CMS failures are not presented as missing or successfully loaded content', async ({ page }) => {
  await stubUnavailableSession(page);
  await page.route('**/api/foundation/v1/content/posts**', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ message: 'Content service unavailable.' }),
  }));
  await page.goto('/learn');
  await expect(page.getByRole('alert')).toContainText('Recently published articles could not be loaded');
  await page.goto('/learn/moisture-retention-loc-guide');
  await expect(page.getByRole('alert')).toContainText('This content could not be loaded');
  await page.goto('/pages/example');
  await expect(page.getByRole('alert')).toContainText('This content could not be loaded');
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
    'Open developer navigation',
    'local-qa-distributor-suspended@example.test',
    'local-qa-distributor-referred@example.test',
  ]) expect(bundle).not.toContain(text);
});

for (const width of [390, 768, 1440]) {
  test(`production storefront and access pages at ${width}px`, async ({ page }) => {
    await stubUnavailableSession(page);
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
        await expect(page.getByText('Online ordering and payment are unavailable', { exact: false })).toHaveCount(0);
        await expect(page.getByRole('button', { name: /Shopping bag/ })).toBeEnabled();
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
      const menuTrigger = page.getByRole('button', { name: 'Open navigation menu' });
      await menuTrigger.click();
      const menu = page.getByRole('dialog', { name: 'Main navigation' });
      await expect(menu).toBeVisible();
      await expect.poll(() => page.locator('body').evaluate(body => body.style.overflow)).toBe('hidden');
      await expect(page.getByRole('button', { name: '60-Screen Register' })).toHaveCount(0);
      await page.keyboard.press('Shift+Tab');
      await expect(menu.getByRole('button', { name: 'Distributor Centre' })).toBeFocused();
      await expect(menu.getByRole('button', { name: 'Business Admin Portal' })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(menu).toHaveCount(0);
      await expect(menuTrigger).toBeFocused();
      expect(await page.locator('body').evaluate(body => body.style.overflow)).toBe('');
    }
  });
}

test('all registered public-facing routes render without overflow or broken images', async ({ page }) => {
  test.setTimeout(120_000);
  await stubUnavailableSession(page);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  const imageFailures: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    const cmsMiss = message.text().includes('404 (Not Found)') && message.location().url.includes('/api/foundation/v1/content/posts/');
    const expectedOutage = message.text().includes('503 (Service Unavailable)') && message.location().url.includes('/api/foundation/v1/');
    if (message.type() === 'error' && !message.text().includes('401 (Unauthorized)') && !cmsMiss && !expectedOutage) {
      consoleErrors.push(message.text());
    }
  });
  page.on('requestfailed', request => failedRequests.push(`${request.method()} ${request.url()}: ${request.failure()?.errorText ?? 'failed'}`));
  page.on('response', response => {
    if (response.request().resourceType() === 'image' && response.status() >= 400) {
      imageFailures.push(`${response.status()} ${response.url()}`);
    }
  });

  const checkResponsiveRoutes = ['/','/about','/contact','/help','/distributors','/distributors/apply','/learn','/shop','/shop/category/Organic','/product/nature-field-shampoo','/search','/cart','/checkout','/account/auth?view=register','/policies/returns'];
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const routes = width === 1440 ? publicRoutes : checkResponsiveRoutes;
    for (const route of routes) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect.poll(() => page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth
      )).toBe(0);
      await page.locator('img').evaluateAll(images => {
        images.forEach(image => image.setAttribute('loading', 'eager'));
      });
      await page.evaluate(async () => {
        await Promise.all(Array.from(document.images, image => image.decode().catch(() => undefined)));
      });
      const brokenImages = await page.evaluate(() =>
        Array.from(document.images)
          .filter(image => !image.complete || image.naturalWidth === 0)
          .map(image => image.src)
      );
      expect(brokenImages, `${route} at ${width}px`).toEqual([]);
    }
  }
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(failedRequests).toEqual([]);
  expect(imageFailures).toEqual([]);
});

test('public browser evidence at desktop, tablet and mobile sizes', async ({ page }) => {
  test.setTimeout(120_000);
  await stubUnavailableSession(page);
  const evidenceDir = path.resolve('artifacts', 'production-readiness');
  mkdirSync(evidenceDir, { recursive: true });

  const screens = [
    ['home', '/', /Make Your Hair\s*Blossom/],
    ['contact', '/contact', 'Let us help you find the right next step.'],
    ['shop', '/shop', 'Shop our collection'],
    ['product', '/product/nature-field-shampoo', 'Product could not be loaded'],
    ['registration', '/account/auth?view=register', 'Create your account'],
    ['help', '/help', 'Product and service information.'],
  ] as const;
  for (const [label, route, heading] of screens) {
    for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(route);
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.locator('img').evaluateAll(images => {
        images.forEach(image => image.setAttribute('loading', 'eager'));
      });
      await page.evaluate(async () => {
        await Promise.all(Array.from(document.images, image => image.decode().catch(() => undefined)));
      });
      await page.screenshot({
        path: path.join(evidenceDir, `${label}-${width}.png`),
        fullPage: true,
      });
    }
  }
});

test('production keeps contact, registration and shopping limitations actionable and truthful', async ({ page }) => {
  test.setTimeout(60_000);
  await stubUnavailableSession(page);

  await page.goto('/contact');
  await expect(page.getByRole('heading', { name: 'Contact us directly' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Email Nature Field' })).toHaveAttribute('href', 'mailto:info@naturefield.com.ng');
  await expect(page.getByRole('complementary').getByRole('link', { name: '+234 818 009 2300' })).toHaveAttribute('href', 'tel:+2348180092300');
  await expect(page.getByRole('button', { name: 'Submit Enquiry' })).toHaveCount(0);

  await page.goto('/distributors/apply');
  await expect(page.getByRole('heading', { name: 'Apply to become a distributor' })).toBeVisible();
  await page.route('**/api/foundation/v1/distributor-applications', route =>
    route.fulfill({ status: 503, json: { message: 'Application service unavailable.' } }));
  await page.getByLabel('Full name').fill('Test Applicant');
  await page.getByLabel('Business or trading name').fill('Test Business');
  const reseller = page.getByRole('radio', { name: /Individual reseller/ });
  if (await reseller.count()) {
    await reseller.check();
    await page.getByLabel('Government ID type').selectOption('nin');
    await page.getByLabel('ID number').fill('12345678901');
  }
  await page.getByLabel('Email address').fill('applicant@example.test');
  await page.getByLabel('Phone number').fill('+234 818 000 0000');
  await page.getByLabel('City', { exact: true }).fill('Ikeja');
  await page.getByLabel('State or region').fill('Lagos');
  await page.getByRole('checkbox', { name: /I agree to let Nature Field/ }).check();
  await page.getByRole('button', { name: 'Submit application', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Application service unavailable');
  await expect(page.getByRole('heading', { name: 'Application received' })).toHaveCount(0);

  await page.goto('/account/auth?view=register');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Enter your full name');
  await page.getByLabel('Full name').fill('Sample Customer');
  await page.getByLabel('Email address').fill('customer@example.test');
  await page.getByLabel('Password', { exact: true }).fill('sample-password-for-test-1');
  await page.locator('#customer-confirm').fill('sample-password-for-test-1');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('alert')).toContainText('Application service unavailable.');

  await page.goto('/help');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByText(/Checkout shows the available payment methods and delivery charges/)).toBeVisible();
  await page.getByRole('button', { name: 'Payment', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/submitting an order does not automatically confirm payment/)).toBeVisible();

  await page.goto('/shop');
  await expect(page.getByRole('button', { name: /^Add .+ to cart$/ })).toHaveCount(0);
  await page.goto('/product/nature-field-shampoo');
  await expect(page.getByRole('alert')).toContainText('Application service unavailable.');
  await expect(page.getByRole('button', { name: 'Add to Shopping Bag' })).toHaveCount(0);

  for (const route of ['/cart', '/checkout']) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/account\/auth\?next=/);
    await expect(page.getByRole('button', { name: /Place order|Pay now/i })).toHaveCount(0);
  }
  await page.goto('/checkout/confirmation/NF-DEMO-UNAVAILABLE');
  await expect(page.getByRole('heading', { name: 'Shopping is unavailable' })).toBeVisible();
});

test('forged demo roles cannot enter protected routes or submit simulated transactions', async ({ page }) => {
  await stubUnavailableSession(page);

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

  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/admin\/auth\?next=%2Fadmin%2Forders/);
  await expect(page.getByRole('heading', { name: 'Orders' })).toHaveCount(0);
  for (const route of ['/admin/users-roles', '/admin/kyc-review']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: 'Console access unavailable' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Super Admin|Demo Controls/i })).toHaveCount(0);
  }
  for (const [route, heading] of [
    ['/checkout/confirmation/fake', 'Shopping is unavailable'],
    ['/checkout//confirmation/fake', 'Shopping is unavailable'],
    ['/contact', 'Contact us directly'],
    ['/extensions/wholesale-shop', 'Page unavailable'],
    ['/screen-map', 'Page unavailable'],
  ] as const) {
    await page.goto(route);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await expect(page.getByRole('button', { name: /Place order|Submit enquiry|Submit application|Super Admin/i })).toHaveCount(0);
  }
  for (const route of ['/cart', '/checkout']) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/account\/auth\?next=/);
    await expect(page.getByRole('button', { name: /Place order|Pay now/i })).toHaveCount(0);
  }
  await page.goto('/distributor/application-status?reference=anything');
  await expect(page.getByRole('heading', { name: 'Track your distributor application' })).toBeVisible();
  await expect(page.getByLabel('Application email')).toBeVisible();
  await expect(page.getByText('Your application is awaiting review.', { exact: false })).toHaveCount(0);
  await page.goto('/shop');
  await expect(page.getByRole('button', { name: /^Add .+ to cart$/ })).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('Application service unavailable.');
  expect(await page.evaluate(() => localStorage.getItem('nf.v2.business_state'))).toBeNull();
});
