import { defineConfig } from '@playwright/test';

const port = Number(process.env.NF_E2E_PORT ?? 3100);

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: `http://127.0.0.1:${port}`, channel: 'chrome' },
  webServer: [
    { command: 'npm run backend:dev', url: 'http://127.0.0.1:3101/api/foundation/v1/ready', reuseExistingServer: false },
    {
      command: `npm run dev:connected -- --port ${port}`,
      url: `http://127.0.0.1:${port}/admin/auth`,
      reuseExistingServer: false,
    },
  ],
});
