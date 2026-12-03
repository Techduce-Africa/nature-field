import { expect, test, type Page } from '@playwright/test';

async function setPersona(page: Page, persona: string) {
  await page.goto('/screen-map');
  await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
  await page.getByLabel(/Active Persona/).selectOption(persona);
  await expect(page.getByLabel('Active Persona (Signed In)')).toBeVisible();
  await page.reload();
}

test('SC-029 only shows the active distributor application despite a foreign reference', async ({ page }) => {
  await setPersona(page, 'dist_active');
  await page.goto('/distributor/application-status?reference=NF-APP-2026-084');

  await expect(page.locator('[data-screen-id="SC-029"]')).toBeVisible();
  const selector = page.getByLabel(/Inspect Application State/);
  await expect(selector.locator('option')).toHaveCount(1);
  await expect(selector.locator('option')).toContainText('Lush Roots Hair Hub');
  await expect(page.getByText('Crown & Coils Beauty Studio')).toHaveCount(0);
});

test('SC-029 shows an empty state for demo distributors without linked application fixtures', async ({ page }) => {
  for (const persona of ['dist_pending_kyc', 'dist_suspended']) {
    await setPersona(page, persona);
    await page.goto('/distributor/application-status');
    await expect(page.locator('[data-screen-id="SC-029"]')).toBeVisible();
    await expect(page.getByText('No local demo application found')).toBeVisible();
    await expect(page.locator('#sc029-select')).toHaveCount(0);
  }
});

test('authorized administration retains the complete application queue', async ({ page }) => {
  await setPersona(page, 'staff_admin');
  await page.goto('/admin/applications');

  await expect(page.locator('[data-screen-id="SC-048"]')).toBeVisible();
  for (const business of [
    'Crown & Coils Beauty Studio',
    'Zara Natural Care Supply',
    'Lush Roots Hair Hub',
    'Unverified Reseller Account',
  ]) {
    await expect(page.getByText(new RegExp(business))).toBeVisible();
  }
  await expect(page.getByText(/NF-APP-2026-/)).toHaveCount(4);
});
