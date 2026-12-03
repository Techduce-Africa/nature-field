import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`customer screens SC-023 to SC-027 fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/screen-map');
    await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
    await page.getByLabel(/Active Persona/).selectOption('customer');
    await expect(page.getByLabel('Active Persona (Signed In)')).toBeVisible();
    await page.getByRole('dialog', { name: 'Developer Demo Controls' }).getByRole('button', { name: 'Customer', exact: true }).click();

    const nav = page.getByRole('navigation', { name: 'Customer account navigation' });
    const header = page.getByRole('banner');
    const main = page.getByRole('main');
    const screens = [
      { id: 'SC-023', heading: /^Welcome back,/, action: null },
      { id: 'SC-024', heading: 'My Orders', action: nav.getByRole('link', { name: 'My Orders' }), inNavigation: true },
      {
        id: 'SC-025',
        heading: /^Order NF-ORD-/,
        action: main.getByRole('button', { name: width === 390 ? 'Open Order Detail' : 'Receipt', exact: true }).first(),
      },
      { id: 'SC-026', heading: 'Personal Profile', action: nav.getByRole('link', { name: 'Profile' }), inNavigation: true },
      { id: 'SC-027', heading: 'Delivery Addresses', action: nav.getByRole('link', { name: 'Addresses' }), inNavigation: true },
    ];

    for (const { id, heading, action, inNavigation } of screens) {
      await test.step(id, async () => {
        if (inNavigation && width === 390) {
          await header.getByRole('button', { name: 'Open Customer account navigation' }).click();
        }
        await action?.click();
        await expect(main.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        expect(await page.evaluate(() => ({
          viewport: window.innerWidth,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }))).toEqual({ viewport: width, overflow: 0 });
        await expect(header.getByRole('button', { name: 'Logout' })).toBeInViewport({ ratio: 1 });
        await expect(header.getByRole('button', { name: 'Back to Shop' })).toBeInViewport({ ratio: 1 });
      });
    }
  });
}
