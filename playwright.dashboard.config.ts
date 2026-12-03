import { defineConfig } from '@playwright/test';

const port = Number(process.env.NF_DASHBOARD_PORT ?? 3102);

export default defineConfig({
  testDir: './e2e',
  testMatch: [
    'dashboard-experience.spec.ts',
    'homepage-transformation.spec.ts',
    'public-revamp.spec.ts',
    'distributor-application-isolation.spec.ts',
    'portal-navigation.spec.ts',
    'customer-responsive.spec.ts',
    'customer-access.spec.ts',
    'partner-access.spec.ts',
  ],
  fullyParallel: false,
  workers: 1,
  timeout: 90000,
  expect: { timeout: 15000 },
  use: { baseURL: `http://127.0.0.1:${port}`, channel: 'chrome' },
  webServer: {
    command: `npm run dev -- --mode test --port ${port}`,
    url: `http://127.0.0.1:${port}/screen-map`,
    reuseExistingServer: false,
    timeout: 120000,
  },
});
