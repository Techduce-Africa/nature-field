import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: ['public-walkthrough.spec.ts'],
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  use: {
    baseURL: 'http://127.0.0.1:3103',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    video: 'on',
  },
  webServer: {
    command: 'npm run dev -- --mode test --port 3103',
    url: 'http://127.0.0.1:3103/',
    reuseExistingServer: false,
    timeout: 120000,
  },
});
