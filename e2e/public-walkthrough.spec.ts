import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';

test('record premium public experience walkthrough', async ({ page }) => {
  const outputDir = path.join(process.cwd(), 'artifacts', 'nature-field-public-revamp');
  fs.mkdirSync(outputDir, { recursive: true });

  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  await page.getByRole('heading', { name: /Make Your Hair\s*Blossom/ }).waitFor();
  await page.evaluate(() => window.scrollTo({ top: 700, behavior: 'smooth' }));
  await page.waitForTimeout(1400);
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight * 0.3, behavior: 'smooth' }));
  await page.waitForTimeout(1400);

  await page.goto('/shop');
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'smooth' }));
  await page.waitForTimeout(1000);
  await page.goto('/shop/category/Organic');
  await page.waitForTimeout(1000);
  await page.goto('/product/nature-field-12-in-1-miracle-oil');
  await page.waitForTimeout(1400);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'smooth' }));
  await page.waitForTimeout(1000);
  await page.goto('/distributors');
  await page.waitForTimeout(1000);
  await page.goto('/learn');
  await page.waitForTimeout(1000);
  await page.goto('/about');
  await page.waitForTimeout(1000);
  await page.goto('/contact');
  await page.waitForTimeout(1000);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForTimeout(900);
  await page.getByRole('navigation', { name: 'Mobile bottom navigation' }).waitFor();

  await page.close();
  const video = page.video();
  if (video) {
    await video.saveAs(path.join(outputDir, 'nature-field-public-walkthrough.webm'));
  }
});
