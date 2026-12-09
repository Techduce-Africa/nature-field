import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const port = Number(process.env.NF_DEV_PREVIEW_E2E_PORT ?? 3192);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: '.',
  testMatch: 'developer-preview.spec.ts',
  fullyParallel: true,
  workers: 2,
  timeout: 60_000,
  outputDir: '../test-results/developer-preview',
  use: { baseURL, channel: process.env.CI ? undefined : 'chrome' },
  webServer: {
    command: `npm run dev:connected -- --port ${port}`,
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    url: baseURL,
    reuseExistingServer: false,
  },
});
