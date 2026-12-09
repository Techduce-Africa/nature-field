import { defineConfig } from '@playwright/test';

const port = Number(process.env.NF_E2E_PORT ?? 3100);

export default defineConfig({
  testDir: './e2e',
  testMatch: 'foundation.spec.ts',
  use: { baseURL: `http://127.0.0.1:${port}`, channel: process.env.CI ? undefined : 'chrome' },
  webServer: [
    { command: 'npm run backend:dev', url: 'http://127.0.0.1:3101/api/foundation/v1/ready', reuseExistingServer: false, timeout: 120000 },
    {
      command: `npm run dev:connected -- --port ${port}`,
      url: `http://127.0.0.1:${port}/admin/auth`,
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
});
