import { defineConfig } from '@playwright/test';

const port = Number(process.env.NF_PRODUCTION_E2E_PORT ?? 3191);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: '.',
  testMatch: 'production-separation.spec.ts',
  outputDir: '../test-results/production-separation',
  use: { baseURL, channel: process.env.CI ? undefined : 'chrome' },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
