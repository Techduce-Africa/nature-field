import { expect, test } from '@playwright/test';

const categories = [
  ['Organic', 'Organic'],
  ['Hair Shampoo', 'Hair Shampoo'],
  ['Hair Conditioner', 'Hair Conditioner'],
  ['Hair Cream', 'Hair Cream'],
  ['Styling Gel', 'Styling & Care'],
] as const;

for (const [width, height] of [[1440, 900], [1440, 768], [1366, 720], [1920, 1080]]) {
  test(`desktop hero fits below the sticky navigation at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const hero = page.getByRole('region', { name: 'Make Your Hair Blossom.' });
    const slider = hero.locator('.home-hero-image');
    const controls = hero.getByRole('group', { name: 'Hero image controls' });
    const heading = hero.getByRole('heading', { level: 1 });
    const description = hero.locator('.home-hero-description');
    const shop = hero.getByRole('button', { name: 'Shop Now' });
    const programme = hero.getByRole('button', { name: 'Explore the programme' });
    const scrollCue = hero.getByRole('link', { name: 'Explore the collection' });

    for (const element of [hero, slider, controls, heading, description, shop, programme, scrollCue]) {
      await expect(element).toBeVisible();
      await expect(element).toBeInViewport({ ratio: 1 });
    }

    const headerBox = await page.getByRole('banner').boundingBox();
    const sliderBox = await slider.boundingBox();
    const controlsBox = await controls.boundingBox();
    const headingBox = await heading.boundingBox();
    const descriptionBox = await description.boundingBox();
    const shopBox = await shop.boundingBox();
    const programmeBox = await programme.boundingBox();
    if (!headerBox || !sliderBox || !controlsBox || !headingBox || !descriptionBox || !shopBox || !programmeBox) {
      throw new Error('Missing layout bounds for the header or hero');
    }
    expect(sliderBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);
    expect(sliderBox.height / height).toBeGreaterThanOrEqual(0.45);
    expect(sliderBox.height / height).toBeLessThanOrEqual(0.47);
    expect(sliderBox.y + sliderBox.height - controlsBox.y - controlsBox.height).toBeLessThanOrEqual(10);
    expect(controlsBox.height).toBeLessThan(40);
    expect(Math.min(headingBox.y, descriptionBox.y)).toBeGreaterThanOrEqual(sliderBox.y + sliderBox.height);
    expect(Math.min(shopBox.y, programmeBox.y)).toBeGreaterThanOrEqual(descriptionBox.y + descriptionBox.height);
    expect(programmeBox.x).toBeGreaterThanOrEqual(shopBox.x + shopBox.width);
    const heroBox = await hero.boundingBox();
    expect(heroBox && heroBox.y + heroBox.height).toBeCloseTo(height, 0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}

test('hero scroll cue reaches the collection by keyboard with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 768 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const cue = page.getByRole('link', { name: 'Explore the collection', exact: true });
  await expect(cue.locator('svg')).toHaveCSS('animation-name', 'none');
  await cue.press('Enter');
  await expect(page).toHaveURL('/#home-collection');
  await expect(page.getByRole('region', { name: 'Find your kind of care.' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Find your kind of care.' })).toBeInViewport({ ratio: 1 });
});

for (const [width, height] of [[320, 568], [390, 844], [768, 1024]]) {
  test(`hero content stays readable and unobstructed at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const hero = page.getByRole('region', { name: 'Make Your Hair Blossom.' });
    const shop = hero.getByRole('button', { name: 'Shop Now' });
    await expect(hero.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(hero.locator('.home-hero-description')).toBeInViewport({ ratio: 1 });
    await expect(hero.locator('.home-hero-image img').first()).toHaveCSS('object-fit', 'cover');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width > 320) {
      await expect(shop).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => scrollY)).toBe(0);
    }
    await shop.click();
    await expect(page).toHaveURL('/shop');
  });
}

for (const width of [390, 768, 1100, 1440]) {
  test(`homepage content and category links work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Make Your Hair Blossom.' })).toBeVisible();
    const sectionNames = await page.locator('.nf-home > section').evaluateAll((sections) =>
      sections.slice(0, 2).map((section) => section.getAttribute('aria-labelledby'))
    );
    expect(sectionNames).toEqual(['home-hero-heading', 'category-heading']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    for (const [label, route] of categories) {
      await page.goto('/');
      await page.getByLabel('Product categories').getByRole('button', { name: new RegExp(label) }).click();
      await expect(page).toHaveURL(`/shop/category/${encodeURIComponent(route)}`);
      await expect(page.getByRole('heading', { name: route, exact: true })).toBeVisible();
    }

    await page.goto('/');
    if (width < 1280) {
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      await expect(page.getByRole('dialog', { name: 'Main navigation' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Close navigation menu' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Main navigation' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Open navigation menu' })).toBeFocused();
    } else {
      await expect(page.getByRole('navigation', { name: 'Main storefront navigation' })).toBeVisible();
    }
  });
}

test('featured products use catalogue imagery, navigate to details and add to the demo cart', async ({ page }) => {
  await page.goto('/');
  const rail = page.getByLabel('Featured products');
  for (const [name, image, price] of [
    ['Nature Field (12 in 1) Scalp Spray', 'scalp-spray.jpg', '₦3,500'],
    ['Nature Field (12-in-1) Miracle Oil', 'miracle-oil.jpg', '₦3,500'],
    ['Nature Field Shampoo', 'shampoo.jpg', '₦2,000'],
    ['Nature Field Sulphur Plus', 'sulphur-plus.jpg', '₦3,000'],
  ]) {
    const product = rail.locator('article').filter({ has: page.getByRole('button', { name, exact: true }) });
    await expect(product.getByRole('img', { name })).toHaveAttribute('src', `/assets/catalog/${image}`);
    await expect(product.getByText(`From ${price}`)).toBeVisible();
  }
  const first = rail.locator('article').first();
  await expect(first.getByRole('img', { name: 'Nature Field (12 in 1) Scalp Spray' })).toHaveAttribute('src', '/assets/catalog/scalp-spray.jpg');
  await expect(rail.getByText(/SKU/)).toHaveCount(0);
  await expect(first.getByText('From ₦3,500')).toBeVisible();
  await expect(first.getByText('Adds 100 g')).toBeVisible();
  const bag = page.getByRole('button', { name: /Shopping bag with/ }).first();
  const initialLabel = await bag.getAttribute('aria-label');
  const initialCount = Number(initialLabel?.match(/\d+/)?.[0]);
  await first.getByRole('button', { name: 'Add Nature Field (12 in 1) Scalp Spray to cart' }).click();
  await expect(bag).toHaveAttribute('aria-label', `Shopping bag with ${initialCount + 1} items`);
  await page.goto('/cart');
  await expect(page.getByText('100 g', { exact: true }).first()).toBeVisible();
  await page.goto('/');
  await first.getByRole('button', { name: 'View Nature Field (12 in 1) Scalp Spray' }).click();
  await expect(page).toHaveURL('/product/nature-field-12-in-1-scalp-spray');
});

test('every featured product opens its matching detail page', async ({ page }) => {
  for (const [name, slug] of [
    ['Nature Field (12 in 1) Scalp Spray', 'nature-field-12-in-1-scalp-spray'],
    ['Nature Field (12-in-1) Miracle Oil', 'nature-field-12-in-1-miracle-oil'],
    ['Nature Field Shampoo', 'nature-field-shampoo'],
    ['Nature Field Sulphur Plus', 'nature-field-sulphur-plus'],
  ]) {
    await page.goto('/');
    await page.getByLabel('Featured products').getByRole('button', { name: `View ${name}`, exact: true }).click();
    await expect(page).toHaveURL(`/product/${slug}`);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
});

test('homepage calls to action and support links navigate to their destinations', async ({ page }) => {
  const links = [
    ['Shop Now', '/shop'],
    ['Explore the programme', '/distributors'],
    ['Discover our story', '/about'],
    ['Explore the journal', '/learn'],
    ['View the full collection', '/shop'],
    ['Read our story', '/about'],
    ['Talk to us', '/contact'],
    ['Shipping Policy', '/policies/shipping'],
  ] as const;
  for (const [name, route] of links) {
    await page.goto('/');
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page).toHaveURL(route);
  }
  await page.goto('/');
  const question = page.getByRole('button', { name: 'What ingredients do Nature Field products use?' });
  await question.click();
  await expect(question).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('The complete approved ingredient list', { exact: false })).toBeVisible();
});

test('mobile featured carousel responds to controls and touch swipes', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/');
  const rail = page.getByLabel('Featured products');
  await rail.scrollIntoViewIfNeeded();
  const next = page.getByRole('button', { name: 'Next featured product' });
  const previous = page.getByRole('button', { name: 'Previous featured product' });
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(page.locator('.home-carousel-controls')).toContainText('02 / 04');
  await previous.click();
  await expect(page.locator('.home-carousel-controls')).toContainText('01 / 04');
  await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBe(0);
  await rail.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));

  const bounds = await rail.boundingBox();
  if (!bounds) throw new Error('Featured product rail is not visible');
  const cdp = await context.newCDPSession(page);
  const y = Math.round(bounds.y + 100);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bounds.x + 260, y }] });
  for (const x of [230, 190, 150, 110, 70]) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + x, y }] });
    await page.waitForTimeout(30);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('.home-carousel-controls')).toContainText('02 / 04');
  await context.close();
});

test('newsletter does not claim an unconnected signup succeeded', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email address', { exact: true }).fill('example@example.com');
  await page.getByRole('button', { name: 'Join the community' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Your email was not saved or sent.' })).toBeVisible();
  await page.getByLabel('Newsletter email address').fill('example@example.com');
  await page.getByRole('button', { name: 'Join', exact: true }).click();
  await expect(page.getByText('Sign-up is unavailable. Your email was not saved or sent.').last()).toBeVisible();
});

test('reduced motion leaves the entire homepage usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Make Your Hair Blossom.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The essentials, considered.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Join the Nature Field family.' })).toBeVisible();
  expect(await page.locator('.home-hero-image img').first().evaluate((image) => getComputedStyle(image).animationName)).toBe('none');
});

test('hero carousel uses only three dots and supports keyboard pagination', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const images = page.locator('.home-hero-image img');
  const controls = page.getByRole('group', { name: 'Hero image controls' });
  const dots = controls.getByRole('button', { name: /^Show image/ });
  await expect(controls.getByRole('button')).toHaveCount(3);
  await expect(dots).toHaveCount(3);
  await expect(images).toHaveCount(3);
  for (const image of await images.all()) {
    expect(await image.getAttribute('src')).toMatch(/^\/assets\/revamp\//);
  }
  for (const image of await images.all()) {
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  }
  await expect(images.nth(0)).toHaveClass(/is-active/);
  await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true');
  await page.clock.fastForward(8000);
  await expect(images.nth(0)).toHaveClass(/is-active/);
  await dots.nth(2).press('Enter');
  await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true');
  await expect(images.nth(2)).toHaveClass(/is-active/);
  await dots.nth(1).click();
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');
  await expect(images.nth(1)).toHaveClass(/is-active/);
});

test('hero falls back when the first image fails to load', async ({ page }) => {
  await page.route('**/assets/revamp/nf-source-1.jpg', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('.home-hero-image img.is-active')).not.toHaveAttribute('src', '/assets/revamp/nf-source-1.jpg');
  await expect.poll(() => page.locator('.home-hero-image img.is-active').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
});

for (const width of [768, 1440]) {
  test(`featured product cards align at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const cards = page.locator('.home-product');
    const firstRow = await cards.evaluateAll((elements) => elements.slice(0, innerWidth < 1024 ? 2 : 4).map((card) => {
      const box = (selector: string) => {
        const element = card.querySelector(selector);
        if (!element) throw new Error(`Missing ${selector}`);
        const rect = element.getBoundingClientRect();
        return { top: rect.top, width: rect.width, height: rect.height };
      };
      return { image: box('.home-product-image'), title: box('.home-product-name'), description: box('.home-product-description'), action: box('.home-product-bottom') };
    }));
    for (const card of firstRow.slice(1)) {
      expect(card.image.width).toBeCloseTo(firstRow[0].image.width, 0);
      expect(card.image.height).toBeCloseTo(firstRow[0].image.height, 0);
      expect(card.title.top).toBeCloseTo(firstRow[0].title.top, 0);
      expect(card.description.top).toBeCloseTo(firstRow[0].description.top, 0);
      expect(card.action.top).toBeCloseTo(firstRow[0].action.top, 0);
    }
    for (const image of await page.locator('.home-product-image img').all()) {
      expect(await image.evaluate((element) => getComputedStyle(element).objectFit)).toBe('contain');
    }
  });
}

test('reduced motion removes the hero crossfade but keeps pagination available', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.home-hero-image img').first()).toHaveClass(/is-active/);
  await expect(page.locator('.home-hero-frame').first()).toHaveCSS('transition-duration', '0s');
  await page.getByRole('button', { name: /^Show image 2/ }).click();
  await expect(page.locator('.home-hero-image img').nth(1)).toHaveClass(/is-active/);
});

test('homepage imagery loads without browser errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  for (const image of await page.locator('.nf-home img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  }
  expect(errors).toEqual([]);
});

for (const width of [390, 768, 1440]) {
  test(`updated natural-hair portraits load at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [route, selector, source] of [
      ['/', '.home-editorial-image img', '/assets/revamp/natural-curls-botanical.jpg'],
      ['/about', 'main section:first-child img', '/assets/revamp/natural-curls-portrait.jpg'],
      ['/learn/botanical-oils-and-shea-guide', 'main img', '/assets/revamp/natural-curls-portrait.jpg'],
    ]) {
      await page.goto(route);
      const image = page.locator(selector).first();
      await expect(image).toHaveAttribute('src', source);
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
    await page.goto('/');
    await expect(page.locator('.home-hero-image img').nth(2)).toHaveAttribute('src', '/assets/revamp/natural-curls-botanical.jpg');
  });
}
