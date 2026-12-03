import { expect, test } from '@playwright/test';
import path from 'node:path';

const screens = [
  ['/account/auth', 'Welcome back', 'customer-sign-in'],
  ['/account/auth?view=register', 'Create your account', 'customer-registration'],
  ['/account/auth?view=verify', 'Verify your email', 'customer-verification'],
  ['/account/recover-password', 'Recover your access', 'customer-forgot-password'],
  ['/account/recover-password?view=reset', 'Reset your password', 'customer-reset-password'],
] as const;

for (const width of [390, 768, 1440]) {
  test(`customer access screens at ${width}px`, async ({ page }) => {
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

test('sign-in, registration and recovery validate without simulating an account', async ({ page }) => {
  await page.goto('/account/auth?next=%2Faccount%2Forders&reason=expired');
  await expect(page.getByRole('status')).toContainText('session has expired');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  await page.getByLabel('Email address').fill('bad');
  await page.getByLabel('Password', { exact: true }).fill('example');
  await page.getByRole('button', { name: 'Show password' }).press('Enter');
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByLabel('Email address').fill('customer@example.test');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('not been signed in');
  await page.getByRole('link', { name: 'Create an account' }).click();
  expect(new URL(page.url()).searchParams.get('next')).toBe('/account/orders');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter your full name.')).toBeVisible();
  await expect(page.getByText('Use at least 8 characters.', { exact: true })).toBeVisible();
  await expect(page.getByText('Accept the Terms and Privacy Policy to continue.')).toBeVisible();
  await page.getByLabel('Full name').fill('Test Customer');
  await page.getByLabel('Email address').fill('customer@example.test');
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByLabel('Confirm password', { exact: true }).fill('different');
  await page.getByRole('button', { name: 'Show confirm password' }).press('Enter');
  await expect(page.getByLabel('Confirm password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('checkbox', { name: /I agree to the Terms/ }).check();
  await expect(page.getByRole('checkbox', { name: /optional marketing/ })).not.toBeChecked();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Passwords must match.')).toBeVisible();
  await page.getByLabel('Confirm password', { exact: true }).fill('password123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('alert')).toContainText('No account was created');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
  await page.getByRole('link', { name: 'Return to sign in' }).click();
  expect(new URL(page.url()).searchParams.get('next')).toBe('/account/orders');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await page.getByRole('button', { name: 'Send reset instructions' }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByLabel('Email address').fill('customer@example.test');
  await page.getByRole('button', { name: 'Send reset instructions' }).click();
  await expect(page.getByRole('alert')).toContainText('No reset instructions were sent');
  expect(new URL(page.url()).searchParams.get('next')).toBe('/account/orders');
});

test('verification supports digit entry, paste and backspace without claiming delivery', async ({ page }) => {
  await page.goto('/account/auth?view=verify&email=customer%40example.test');
  await expect(page.getByText('Destination: c***@example.test')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Back to shop' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Digit 1')).toBeFocused();
  expect(await page.getByLabel('Digit 1').evaluate(element => getComputedStyle(element).boxShadow)).not.toBe('none');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.getByText('Enter all six digits.')).toBeVisible();
  const first = page.getByLabel('Digit 1');
  await first.pressSequentially('1');
  await expect(page.getByLabel('Digit 2')).toBeFocused();
  await page.getByLabel('Digit 2').press('Backspace');
  await expect(first).toBeFocused();
  await expect(first).toHaveValue('');
  await first.evaluate(element => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '123456');
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }));
  });
  for (let index = 1; index <= 6; index++) await expect(page.getByLabel(`Digit ${index}`)).toHaveValue(String(index));
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.getByRole('alert')).toContainText('could not be checked');
  await page.getByRole('button', { name: 'Resend code' }).click();
  await expect(page.getByRole('alert')).toContainText('No code was sent or resent');
  await expect(page.getByText(/Resend cooldown: inactive/)).toBeVisible();
});

test('reset does not claim token validation or a password change', async ({ page }) => {
  await page.goto('/account/recover-password?view=reset&token=unverified');
  await expect(page.getByText(/Reset links cannot be validated/)).toBeVisible();
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByText('Use at least 8 characters.', { exact: true })).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill('newpassword');
  await page.getByLabel('Confirm new password', { exact: true }).fill('different');
  await page.getByRole('button', { name: 'Show new password', exact: true }).press('Enter');
  await expect(page.getByLabel('New password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByText('Passwords must match.')).toBeVisible();
  await page.getByLabel('Confirm new password', { exact: true }).fill('newpassword');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('alert')).toContainText('no password was changed');
});
