import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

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
  '/shop',
  '/shop/category/Organic',
  '/shop/category/Hair%20Shampoo',
  '/shop/category/Hair%20Conditioner',
  '/search',
  '/cart',
  '/checkout',
  '/account/auth',
  '/distributor/auth',
  '/admin/auth',
  '/policies/shipping',
  '/policies/returns',
  '/policies/privacy',
  '/policies/terms',
];

for (const width of [390, 1440]) {
  test(`About standards and Contact hero remain readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/about');
    const story = page.getByRole('region', { name: /Haircare should feel clear/ });
    await expect(story.getByRole('heading', { level: 3 })).toHaveText(['Who we are', 'Where we start']);
    const standards = page.getByRole('region', { name: 'What you can expect' });
    await expect(standards.getByRole('heading', { level: 3 })).toHaveText([
      'Quality assurance',
      'Health-conscious care',
      'Dedicated support',
    ]);
    const boxes = await standards.getByRole('article').evaluateAll((cards) =>
      cards.map((card) => ({ top: card.getBoundingClientRect().top, left: card.getBoundingClientRect().left })),
    );
    if (width === 390) {
      expect(boxes[1].top).toBeGreaterThan(boxes[0].top);
      expect(boxes[1].left).toBe(boxes[0].left);
    } else {
      expect(boxes[1].left).toBeGreaterThan(boxes[0].left);
      expect(boxes[1].top).toBe(boxes[0].top);
    }

    await page.goto('/contact');
    const hero = page.getByRole('region', { name: 'Let us help you find the right next step.' });
    await expect(hero.getByRole('heading')).toBeInViewport({ ratio: 1 });
    const photo = hero.locator('img[alt=""]');
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    await expect(photo).toHaveCSS('object-fit', 'cover');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole('button', { name: 'Submit Enquiry' })).toBeVisible();
  });
}

for (const width of [320, 1440]) {
  test(`floating cart stays in sync and clear of other controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const floating = page.getByRole('button', { name: /^Open mini-cart/ });
    const miniCart = page.getByRole('dialog', { name: 'Your shopping bag' });
    const close = miniCart.getByRole('button', { name: 'Close mini-cart' });
    const header = page.getByRole('banner');
    await expect(floating).toHaveAccessibleName('Open mini-cart, 2 items, subtotal ₦7,000');
    const initial = await floating.boundingBox();
    await page.getByRole('button', { name: 'Add Nature Field (12 in 1) Scalp Spray to cart' }).click();
    await expect(floating).toHaveAccessibleName('Open mini-cart, 3 items, subtotal ₦10,500');
    await expect(floating).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);

    const toast = page.locator('.nf-toast-host').filter({ hasText: 'Added to shopping bag' });
    await expect(toast).toBeVisible();
    const toastBox = await toast.boundingBox();
    const dock = await floating.boundingBox();
    if (!toastBox || !dock || !initial) throw new Error('Missing notification or cart bounds');
    expect(dock.y).toBe(initial.y);
    expect(dock.x + dock.width).toBe(initial.x + initial.width);
    expect(toastBox.y + toastBox.height).toBeLessThan(dock.y);
    if (width < 768) {
      const nav = await page.getByRole('navigation', { name: 'Mobile bottom navigation' }).boundingBox();
      if (!nav) throw new Error('Missing mobile navigation bounds');
      expect(dock.y + dock.height).toBeLessThan(nav.y);
    }

    await floating.click();
    await expect(close).toBeFocused();
    await expect(miniCart).toBeInViewport({ ratio: 1 });
    const spray = miniCart.getByRole('listitem').filter({ hasText: 'Scalp Spray' });
    await expect(spray.locator('img')).toHaveAttribute('src', '/assets/catalog/scalp-spray.jpg');
    await expect(spray.getByRole('group')).toHaveText('2');
    await spray.getByRole('button', { name: /^Increase quantity/ }).click();
    await expect(miniCart.getByRole('status')).toContainText('₦14,000');
    await page.keyboard.press('Escape');
    await expect(floating).toBeFocused();
    await expect(floating).toHaveAccessibleName('Open mini-cart, 4 items, subtotal ₦14,000');

    await header.getByRole('button', { name: 'Shopping bag with 4 items' }).click();
    await expect(page).toHaveURL('/cart');
    await page.getByRole('button', { name: /Decrease quantity for .*Scalp Spray/ }).click();
    await expect(floating).toHaveAccessibleName('Open mini-cart, 3 items, subtotal ₦10,500');
    await page.reload();
    await expect(floating).toHaveAccessibleName('Open mini-cart, 3 items, subtotal ₦10,500');

    await floating.click();
    await miniCart.getByRole('button', { name: /Remove .*Miracle Oil/ }).click();
    await expect(miniCart.getByRole('status')).toContainText('₦7,000');
    await miniCart.getByRole('button', { name: /Remove .*Scalp Spray/ }).click();
    await expect(miniCart.getByText('Your shopping bag is empty.')).toBeVisible();
    await miniCart.getByRole('button', { name: 'Continue shopping' }).click();
    await expect(header.getByRole('button', { name: 'Shopping bag with 0 items' })).toBeFocused();
    await expect(floating).toHaveCount(0);

    await page.goto('/');
    await page.getByRole('button', { name: 'Add Nature Field (12 in 1) Scalp Spray to cart' }).click();
    await floating.click();
    await miniCart.getByRole('button', { name: 'Proceed to Checkout' }).click();
    await expect(page).toHaveURL('/checkout');
    await expect(miniCart).toHaveCount(0);
    await expect(floating).toHaveCount(0);
  });
}

test('distributor timeline is linked in-page and shows the onboarding steps in order', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/distributors');
  await page.getByRole('link', { name: 'How it works' }).click();
  await expect(page).toHaveURL('/distributors#how-it-works');
  const timeline = page.getByRole('region', { name: 'How it works' });
  await expect(timeline).toBeFocused();
  await expect(timeline.getByRole('heading', { name: 'How it works' })).toBeInViewport();
  await expect(timeline.getByRole('heading', { level: 3 })).toHaveText([
    'Submit your application',
    'Business and compliance review',
    'Verify your documents',
    'Manage your approved account',
  ]);
  await expect(timeline.getByRole('heading', { level: 3 }).first().locator('..')).toHaveCSS('transform', 'none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await timeline.getByRole('button', { name: 'Proceed to Application' }).click();
  await expect(page).toHaveURL('/distributors/apply');
});

test('legacy distributor guide links open the timeline and cards reveal on scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 650 });
  await page.goto('/distributors/how-it-works');
  await expect(page).toHaveURL('/distributors#how-it-works');
  const timeline = page.getByRole('region', { name: 'How it works' });
  await expect(timeline.getByRole('heading', { name: 'How it works' })).toBeInViewport();
  const lastCard = timeline.getByRole('heading', { name: 'Manage your approved account' }).locator('..');
  await expect(lastCard).toHaveCSS('opacity', '0.8');
  await lastCard.scrollIntoViewIfNeeded();
  await expect(lastCard).toHaveCSS('opacity', '1');
});

test('supplied brand mark appears in the header, footer and mobile menu', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/shop');
    const headerLogo = page.getByRole('button', { name: 'Nature Field home' }).locator('img');
    const footerLogo = page.locator('footer img[src="/assets/nature-field-logo.png"]');
    for (const image of [headerLogo, footerLogo]) {
      await expect(image).toHaveAttribute('src', '/assets/nature-field-logo.png');
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
    }
    if (width === 390) {
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      await expect(page.getByRole('dialog', { name: 'Main navigation' }).locator('img[src="/assets/nature-field-logo.png"]')).toBeVisible();
      await page.getByRole('button', { name: 'Close navigation menu' }).click();
    }
    await headerLogo.click();
    await expect(page).toHaveURL('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});

test('public calls to action retain readable contrast', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const targets = [
    { route: '/', name: 'Shop Now' },
    { route: '/', name: 'Join the community' },
    { route: '/about', name: 'Explore the collection' },
    { route: '/distributors/faq', name: 'Apply Now' },
  ];

  for (const { route, name } of targets) {
    await page.goto(route);
    const button = page.getByRole('button', { name, exact: true });
    await button.scrollIntoViewIfNeeded();
    for (const hover of [false, true]) {
      if (hover) await button.hover();
      const ratio = await button.evaluate((element) => {
        const style = getComputedStyle(element);
        const parse = (color: string) => {
          const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number);
          if (!channels || channels.length !== 3) throw new Error(`Unexpected color: ${color}`);
          return channels.map((channel) => {
            const value = channel / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
        };
        const foreground = parse(style.color);
        const background = parse(style.backgroundColor);
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      });
      expect(ratio, `${route} ${name}, hover=${hover}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

for (const width of [390, 768, 1440]) {
  test(`shop banner and distributor image remain responsive at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/shop');
    const banner = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Care for every part of your washday.' }) });
    await expect(banner.locator('img')).toBeVisible();
    await expect(banner.locator('img')).toHaveAttribute('src', '/assets/revamp/nf-source-1.jpg');
    const bounds = await banner.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeLessThanOrEqual(width === 390 ? 400 : 330);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    await page.goto('/distributors');
    const portrait = page.getByAltText('Black woman with natural afro hair');
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveAttribute('src', '/assets/revamp/portrait-afro.jpg');
    expect(await portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  });
}

for (const width of [390, 768, 1440]) {
  test(`public website and storefront render without overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });

    for (const route of publicRoutes) {
      await page.goto(route);
      await expect(page.getByRole('main').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        )
      ).toBe(0);
    }

    if (width === 390) {
      await page.goto('/');
      await expect(page.getByRole('navigation', { name: 'Mobile bottom navigation' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Make Your Hair Blossom' })).toBeVisible();
    }
  });
}

test('public catalogue and product detail preserve visible product interactions', async ({ page }) => {
  await page.goto('/shop');
  await expect(page.getByRole('heading', { name: 'Natural care, thoughtfully made' })).toBeVisible();
  await page.locator('input[type="search"]').fill('Mentholated');
  await expect(page.getByText('Nature Field Mentholated Shampoo')).toBeVisible();

  await page.goto('/product/nature-field-shampoo');
  await expect(page.getByRole('heading', { name: 'Nature Field Shampoo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to Shopping Bag' })).toBeVisible();
  await page.getByRole('button', { name: 'Add to Shopping Bag' }).click();
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your Shopping Bag', exact: true })).toBeVisible();
});

test('public pages load image assets and produce no failed image requests', async ({ page }) => {
  const failedResources: string[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'image' && response.status() >= 400) {
      failedResources.push(`${response.status()} ${response.url()}`);
    }
  });

  for (const route of ['/', '/about', '/shop', '/product/nature-field-shampoo', '/learn']) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
  }

  expect(failedResources).toEqual([]);
  const brokenImages = await page.evaluate(() =>
    Array.from(document.images)
      .filter((image) => !image.complete || image.naturalWidth === 0)
      .map((image) => image.src)
  );
  expect(brokenImages).toEqual([]);
});

test('reduced motion renders public homepage content without hidden reveals', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Make Your Hair Blossom' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);
  await expect(page.getByRole('heading', { name: 'Join the Nature Field family' })).toBeVisible();
});

test('public homepage captures desktop and mobile presentation evidence', async ({ page }) => {
  const screenshotDir = path.join(process.cwd(), 'artifacts', 'nature-field-public-revamp');
  fs.mkdirSync(screenshotDir, { recursive: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(screenshotDir, 'nature-field-homepage-desktop.png'),
    fullPage: true,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(screenshotDir, 'nature-field-homepage-mobile.png'),
    fullPage: true,
  });
});

test('capture public route presentation evidence', async ({ page }) => {
  const screenshotDir = path.join(process.cwd(), 'artifacts', 'nature-field-public-revamp');
  fs.mkdirSync(screenshotDir, { recursive: true });
  const routes = [
    ['shop', '/shop'],
    ['product-detail', '/product/nature-field-shampoo'],
    ['category', '/shop/category/Hair%20Shampoo'],
    ['distributors', '/distributors'],
    ['learn', '/learn'],
    ['about', '/about'],
    ['contact', '/contact'],
  ] as const;

  for (const [name, route] of routes) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(screenshotDir, `${name}-desktop.png`), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(screenshotDir, `${name}-mobile.png`), fullPage: true });
  }
});
