import { expect, test } from '@playwright/test';

test('staging serves SPA routes and the API without falling back on missing resources', async ({ request, page }) => {
  const document = await page.goto('/admin/auth');
  expect(document?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page.getByLabel('Staff email')).toBeVisible();
  const ready = await request.get('/api/foundation/v1/ready');
  expect(ready.ok()).toBe(true);
  expect(await ready.json()).toEqual({ status: 'ready' });
  expect((await request.get('/api/foundation/v1/session')).status()).toBe(401);
  const missingApi = await request.get('/api/missing');
  expect(missingApi.status()).toBe(404);
  expect(await missingApi.json()).toMatchObject({ code: 'NOT_FOUND' });
  for (const url of [
    '/assets/missing',
    '/assets/aistudio/Nature_Field_PROJECT_GOVERNANCE_59bda256.md',
    '/assets/aistudio/Nature_Field_Technical_Recommendation_49d0d988.pdf',
    '/assets/aistudio/Nature_Field_Screen_ID_Mismatch_Register_a944266d.csv',
  ]) {
    expect((await request.get(url)).status(), url).toBe(404);
  }
  const image = await request.get('/assets/aistudio/NF_Botanical_Still_Life_Concept_32a5e8a5.jpg');
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toBe('image/jpeg');
});
