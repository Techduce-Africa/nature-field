import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const portals = [
  {
    name: 'Customer',
    persona: 'customer',
    role: 'customer',
    screens: [
      ['/account', 'SC-023'],
      ['/account/orders', 'SC-024'],
      ['/account/orders/NF-ORD-2026-1049', 'SC-025'],
      ['/account/profile', 'SC-026'],
      ['/account/addresses', 'SC-027'],
    ],
    overviewScreenId: 'SC-023',
    overview: {
      chart: 'Order activity over time',
      period: 'Order activity period',
      detail: 'order activity over time data points',
      action: 'View my orders',
      destination: 'SC-024',
    },
  },
  {
    name: 'Distributor',
    persona: 'dist_active',
    role: 'approved_distributor',
    screens: [
      ['/distributor/application-status', 'SC-029'],
      ['/distributor', 'SC-030'],
      ['/distributor/orders', 'SC-034'],
      ['/distributor/orders/NF-DST-2026-2011', 'SC-035'],
      ['/distributor/referrals', 'SC-036'],
      ['/distributor/referrals/ref-01', 'SC-037'],
      ['/distributor/cashback', 'SC-038'],
      ['/distributor/cashback/history', 'SC-039'],
      ['/distributor/kyc', 'SC-040'],
      ['/distributor/profile', 'SC-042'],
      ['/distributor/support', 'SC-043'],
    ],
    overviewScreenId: 'SC-030',
    overview: {
      chart: 'Own-purchase activity',
      period: 'Distributor order period',
      detail: 'own-purchase activity data points',
      action: 'Share sample referral',
      destination: 'SC-036',
    },
  },
  {
    name: 'Business administration',
    persona: 'staff_admin',
    role: 'admin',
    screens: [
      ['/admin', 'SC-044'],
      ['/admin/orders', 'SC-045'],
      ['/admin/products', 'SC-046'],
      ['/admin/customers', 'SC-047'],
      ['/admin/applications', 'SC-048'],
      ['/admin/distributors', 'SC-049'],
      ['/admin/referrals', 'SC-052'],
      ['/admin/cashback-ledger', 'SC-053'],
      ['/admin/cashback-approvals', 'SC-054'],
      ['/admin/kyc-review', 'SC-055'],
      ['/admin/reports', 'SC-056'],
      ['/admin/cms', 'SC-058'],
      ['/admin/users-roles', 'SC-059'],
      ['/admin/audit', 'SC-060'],
    ],
    overviewScreenId: 'SC-044',
    overview: {
      chart: 'Recorded order activity by channel',
      period: 'Order activity period',
      detail: 'recorded order activity by channel data points',
      action: 'Open order queue',
      destination: 'SC-045',
    },
  },
] as const;

async function setPersona(page: Page, persona: string, role: string) {
  await page.goto('/screen-map');
  await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
  await page.getByLabel(/Active Persona/).selectOption(persona);
  await expect(page.getByLabel('Active Persona (Signed In)')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('nf.v2.demo_session')))
    .toContain(`"role":"${role}"`);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' })).toBeVisible();
}

for (const width of [390, 768, 1440]) {
  test(`all portal dashboard screens render without overflow at ${width}px`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: 900 });

    for (const portal of portals) {
      await test.step(portal.name, async () => {
        await setPersona(page, portal.persona, portal.role);

        for (const [route, screenId] of portal.screens) {
          await test.step(screenId, async () => {
            await page.goto(route);
            await expect(page.locator(`[data-screen-id="${screenId}"]`)).toBeVisible();
            await expect(page.getByRole('note', { name: 'Development fixture notice' })).toBeVisible();
            await page.evaluate(() => document.fonts.ready);
            if (screenId === 'SC-046' && process.env.NF_PRODUCT_SCREENSHOTS) {
              await page.screenshot({
                path: path.join(process.env.NF_PRODUCT_SCREENSHOTS, `admin-products-after-${width}.png`),
                fullPage: true,
              });
            }
            expect(
              await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth
              )
            ).toBe(0);

            if (screenId === portal.overviewScreenId) {
              const chart = page.getByRole('heading', { name: portal.overview.chart });
              await expect(chart).toBeVisible();
              const period = page.getByRole('group', { name: portal.overview.period });
              await period.getByRole('button', { name: '7D' }).click();
              await expect(period.getByRole('button', { name: '7D' })).toHaveAttribute('aria-pressed', 'true');
              const points = page.getByRole('group', { name: portal.overview.detail });
              const firstPoint = points.getByRole('button').first();
              await firstPoint.focus();
              await page.keyboard.press('Enter');
              await expect(firstPoint).toHaveAttribute('aria-pressed', 'true');
              await expect(
                page.locator('[role="status"]').filter({ hasText: /: .*₦/ }).last()
              ).toBeVisible();

              if (width === 1440 && process.env.NF_DASHBOARD_SCREENSHOTS) {
                const fileName = portal.name.toLowerCase().replace(/ /g, '-') + '-overview.png';
                await page.screenshot({
                  path: path.join(process.env.NF_DASHBOARD_SCREENSHOTS, fileName),
                  fullPage: true,
                });
              }

              await page.getByRole('button', { name: portal.overview.action }).click();
              await expect(page.locator(`[data-screen-id="${portal.overview.destination}"]`)).toBeVisible();
            }

            if (screenId === 'SC-046' && width === 1440) {
              const search = page.getByRole('searchbox', { name: 'Search catalogue records' });
              await search.fill('0017');
              await expect(page.getByRole('button', { name: /Nature Field Shampoo/ })).toBeVisible();
              await page.getByLabel('Catalogue category filter').selectOption('Hair Cream');
              await expect(page.getByText('No product records match these filters.')).toBeVisible();
              await page.getByLabel('Catalogue category filter').selectOption('all');
              await page.getByLabel('Catalogue visibility filter').selectOption('visible');
              await expect(page.getByRole('button', { name: /Nature Field Shampoo/ })).toBeVisible();
              await page.getByLabel('Catalogue visibility filter').selectOption('all');
              await search.fill('');

              await page.getByRole('button', { name: /Nature Field Shampoo/ }).first().click();
              const workspace = page.getByRole('region', { name: 'Selected product workspace' });
              await expect(workspace.getByRole('heading', { name: 'Nature Field Shampoo' })).toBeVisible();
              await workspace.getByRole('button', { name: 'Edit Product' }).click();
              const productEditor = page.getByRole('dialog', { name: /Edit product · Nature Field Shampoo/ });
              await expect(productEditor.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
              await productEditor.getByRole('button', { name: 'Cancel' }).click();

              await search.fill('Herbal Hair Cream');
              await page.getByRole('button', { name: /Nature Field Herbal Hair Cream/ }).click();
              const relatedOrders = page.getByRole('region', { name: 'Related order lines' });
              await expect(relatedOrders.getByText('NF-ORD-2026-1049')).toBeVisible();
              await relatedOrders.getByRole('button', { name: 'Open order', exact: true }).click();
              await expect(page).toHaveURL(/\/admin\/orders\?order=NF-ORD-2026-1049/);
              await expect(page.getByRole('dialog')).toContainText('NF-ORD-2026-1049');
            }
          });
        }
      });
    }
  });
}
