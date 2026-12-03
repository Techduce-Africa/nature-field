import { expect, test } from '@playwright/test';
import path from 'node:path';

const screens = [
  ['/distributor/auth', 'Partner access', 'distributor-sign-in'],
  ['/distributor/auth?view=invite', 'Accept your invitation', 'distributor-invitation'],
  ['/distributor/auth?view=forgot', 'Recover your access', 'distributor-recovery'],
  ['/distributor/auth?view=reset', 'Reset your password', 'distributor-reset'],
  ['/admin/auth?view=invite', 'Accept your invitation', 'staff-invitation'],
  ['/admin/auth?view=forgot', 'Recover your access', 'staff-recovery'],
  ['/admin/auth?view=reset', 'Reset your password', 'staff-reset'],
  ['/admin/auth', 'Welcome back', 'staff-sign-in-unconnected'],
] as const;

for (const width of [390, 768, 1440]) {
  test(`partner and staff access screens at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [url, title, name] of screens) {
      await page.goto(url);
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      await expect(page.getByRole('navigation')).toHaveCount(0);
      if (width === 1440 && process.env.NF_AUTH_SCREENSHOTS) {
        await page.screenshot({ path: path.join(process.env.NF_AUTH_SCREENSHOTS, `${name}.png`), fullPage: true });
      }
    }
  });
}

for (const portal of ['distributor', 'admin'] as const) {
  test(`${portal} invitation requires matching credentials but cannot activate`, async ({ page }) => {
    await page.goto(`/${portal}/auth?view=invite&token=unverified`);
    await expect(page.getByText(/cannot be checked for validity, expiry or revocation/)).toBeVisible();
    await page.getByRole('button', { name: 'Accept invitation' }).click();
    await expect(page.getByText('Use at least 8 characters.', { exact: true })).toBeVisible();
    await expect(page.getByText('Acknowledge the terms to continue.')).toBeVisible();
    await page.getByLabel('New password', { exact: true }).fill('example-password');
    await page.getByLabel('Confirm new password', { exact: true }).fill('different');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Accept invitation' }).click();
    await expect(page.getByText('Passwords must match.')).toBeVisible();
    await page.getByLabel('Confirm new password', { exact: true }).fill('example-password');
    await page.getByRole('button', { name: 'Show new password', exact: true }).press('Enter');
    await expect(page.getByLabel('New password', { exact: true })).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Accept invitation' }).click();
    await expect(page.getByRole('alert')).toContainText('No account was activated');
    await expect(page.getByLabel('New password', { exact: true })).toHaveValue('');
    await page.getByRole('link', { name: 'Return to sign in' }).click();
    await expect(page).toHaveURL(new RegExp(`/${portal}/auth$`));
  });
}

test('distributor sign-in, recovery and application status remain distinct', async ({ page }) => {
  await page.goto('/distributor/auth?reason=expired');
  await expect(page.getByRole('status')).toContainText('session has expired');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByLabel('Email address').fill('partner@example.test');
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('not been signed in');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email address').fill('partner@example.test');
  await page.getByRole('button', { name: 'Send reset instructions' }).click();
  await expect(page.getByRole('alert')).toContainText('No reset instructions were sent');
  await page.goto('/screen-map');
  await page.getByRole('button', { name: 'Open Demo Controls and Role Switcher' }).click();
  await page.getByLabel(/Active Persona/).selectOption('dist_active');
  await expect(page.getByLabel('Active Persona (Signed In)')).toBeVisible();
  await page.reload();
  await page.goto('/distributor/application-status');
  await expect(page.getByRole('status')).toContainText('Application approval, account provisioning, activation, KYC and commercial eligibility are separate');
  const approved = await page.locator('#sc029-select option').filter({ hasText: '(Approved)' }).getAttribute('value');
  expect(approved).toBeTruthy();
  await page.getByLabel(/Inspect Application State/).selectOption(approved!);
  await expect(page.getByText(/Approval alone does not grant account access/)).toBeVisible();
  await page.getByRole('button', { name: 'View invitation access' }).click();
  await expect(page).toHaveURL(/\/distributor\/auth\?view=invite/);
});

test('staff form remains explicit when the connected foundation is unavailable', async ({ page }) => {
  await page.goto('/admin/auth');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByLabel('Staff email').fill('staff@example.test');
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('You have not been signed in');
  await expect(page.getByRole('link', { name: /register/i })).toHaveCount(0);
});

test('demo application hands its reference to the local status tracker', async ({ page }) => {
  await page.goto('/distributors/apply');
  await expect(page.getByRole('status')).toContainText('not submitted for real review');
  await page.getByLabel('Full Legal Name').fill('Test Applicant');
  await page.getByLabel('Business / Salon Name').fill('Test Business');
  await page.locator('#da-email').fill('applicant@example.test');
  await page.getByLabel('Phone Number').fill('+234 800 123 4567');
  await page.getByLabel('City / LGA').fill('Ikeja');
  await page.getByLabel('Distribution / Retail Channel Focus').fill('Salon');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Submit Distributor Application' }).click();
  await expect(page.getByText(/This does not create an account or start a real review/)).toBeVisible();
  await page.getByRole('main').getByRole('button', { name: 'Check Application Status' }).click();
  await expect(page).toHaveURL(/reference=/);
  await expect(page.getByRole('heading', { name: 'Test Business' })).toBeVisible();
});
