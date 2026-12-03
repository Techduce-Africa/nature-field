import { defineConfig } from '@playwright/test';

const port = Number(process.env.NF_E2E_PORT ?? 3100);

export default defineConfig({
  testDir: '.',
  testMatch: 'foundation.spec.ts',
  outputDir: '../test-results/production-foundation',
  use: { baseURL: `http://127.0.0.1:${port}`, channel: 'chrome' },
  webServer: [
    { command: 'npm run backend:dev', url: 'http://127.0.0.1:3101/api/foundation/v1/ready', reuseExistingServer: false, timeout: 120000 },
    {
      command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
      url: `http://127.0.0.1:${port}/admin/auth`,
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
});
