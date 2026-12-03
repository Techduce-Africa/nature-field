import { defineConfig } from '@playwright/test';

const port = Number(process.env.NF_E2E_PORT ?? 3137);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: '.',
  testMatch: ['customer-responsive.spec.ts', 'portal-navigation.spec.ts', 'customer-access.spec.ts', 'partner-access.spec.ts'],
  outputDir: '../test-results/customer-responsive',
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: `npm run dev -- --port ${port}`,
    url: `${baseURL}/account/auth`,
    reuseExistingServer: false,
  },
});
