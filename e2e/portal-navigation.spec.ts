import { expect, test } from '@playwright/test';

const portals = [
  {
    auth: '/account/auth', label: 'Customer account navigation', persona: 'customer',
    privateLink: 'My Orders', publicLink: 'Password Recovery', landing: '/account',
    destination: '/account/orders', heading: 'My Orders',
  },
  {
    auth: '/distributor/application-status', label: 'Distributor navigation', persona: 'dist_pending_kyc',
    privateLink: 'Verification / KYC', publicLink: 'Application Status', landing: '/distributor',
    destination: '/distributor/kyc',
    heading: 'Distributor Verification / KYC',
  },
  {
    auth: '/admin/auth', label: 'Business administration navigation', persona: 'staff_finance',
    privateLink: 'Cashback Approvals', publicLink: 'Staff Sign In', landing: '/admin/cashback-approvals',
    destination: '/admin/cashback-approvals',
    heading: 'Cashback Approvals & Reversals',
  },
];

for (const width of [390, 768, 1440]) {
  test(`portal navigation at ${width}px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 760 });
    for (const portal of portals) {
      await test.step(portal.label, async () => {
        await page.goto('/screen-map');
        await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
        await page.getByLabel(/Active Persona/).selectOption(portal.persona);
        await expect(page.getByLabel('Active Persona (Signed In)')).toBeVisible();
        await page.goto(portal.landing);
        const trigger = page.getByRole('button', { name: `Open ${portal.label}` });
        const drawer = page.getByRole('dialog', { name: portal.label });
        const nav = page.getByRole('navigation', { name: portal.label });
        const main = page.getByRole('main');
        if (width < 1024) {
          await expect(nav).toHaveCount(0);
          await trigger.press('Enter');
          await expect(drawer).toBeVisible();
          await expect(trigger).toHaveAttribute('aria-expanded', 'true');
          await expect(drawer.getByRole('button', { name: `Close ${portal.label}` })).toBeFocused();
          await page.keyboard.press('Tab');
          await expect(drawer.getByRole('link', { name: 'Nature Field' })).toBeFocused();
          await page.keyboard.press('Escape');
          await expect(drawer).toHaveCount(0);
          await expect(trigger).toBeFocused();
          await trigger.click();
        } else {
          await expect(trigger).toHaveCount(0);
          await expect(page.getByRole('complementary').getByRole('navigation', { name: portal.label })).toBeVisible();
        }

        await expect(nav.getByRole('link', { name: portal.privateLink })).toBeVisible();
        if (width < 1024) {
          await page.mouse.click(width - 8, 28);
          await expect(drawer).toHaveCount(0);
          await expect(trigger).toBeFocused();
        }

        if (width < 1024) await trigger.click();
        if (portal.auth === '/admin/auth') {
          await expect(nav.getByRole('link', { name: 'Orders Queue' })).toHaveCount(0);
          await expect(nav.getByRole('link', { name: 'KYC Review' })).toHaveCount(0);
          await expect(nav.getByRole('link', { name: 'Users & Roles' })).toHaveCount(0);
          await expect(nav.getByRole('heading', { name: 'Catalogue & content' })).toHaveCount(0);
        }
        await nav.getByRole('link', { name: portal.privateLink, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`${portal.destination}$`));
        await expect(main.getByRole('heading', { level: 1, name: portal.heading })).toBeVisible();
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

        if (width < 1024) {
          await expect(drawer).toHaveCount(0);
          await expect(main).toBeFocused();
          await trigger.click();
        }
        await expect(nav.locator('[aria-current]')).toHaveCount(1);
        await expect(nav.getByRole('link', { name: portal.privateLink })).toHaveAttribute('aria-current', 'page');
        if (width < 1024) await page.keyboard.press('Escape');
      });
    }
  });
}

test('desktop sidebar stays visible on scroll and a drawer closes on resize', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 600 });
  await page.goto('/screen-map');
  await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
  await page.getByLabel(/Active Persona/).selectOption('customer');
  await expect(page.getByLabel('Active Persona (Signed In)')).toBeVisible();
  await page.goto('/account');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: /^Welcome back,/ })).toBeVisible();
  await page.getByRole('button', { name: 'Open Customer account navigation' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 600 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(main).toBeFocused();
  const sidebar = page.getByRole('complementary');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(Math.abs((await sidebar.boundingBox())!.y)).toBeLessThan(1);
  await expect(sidebar.getByRole('link', { name: 'Overview' })).toBeInViewport();
});

test('admin navigation follows role changes without replacing direct route guards', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 760 });
  await page.goto('/screen-map');
  await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
  await page.getByLabel(/Active Persona/).selectOption('staff_kyc');
  await expect(page.getByLabel('Active Persona (Signed In)')).toBeVisible();
  await page.goto('/admin/kyc-review');
  const nav = page.getByRole('navigation', { name: 'Business administration navigation' });
  await expect(nav.getByRole('link', { name: 'KYC Review' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Applications Queue' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Cashback Approvals' })).toHaveCount(0);
  await page.goto('/admin/cashback-approvals');
  await expect(page.getByText('Finance Reviewer Duty Separation Enforced')).toBeVisible();
  await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
  await page.getByLabel('Active Persona (Signed In)').selectOption('staff_admin');
  await expect(nav.getByRole('link', { name: 'Cashback Approvals' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Users & Roles' })).toBeVisible();
});
