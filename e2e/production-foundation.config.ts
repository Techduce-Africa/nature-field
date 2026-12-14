import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const database = process.env.DATABASE_URL;
const testDatabase = database && URL.canParse(database) ? new URL(database) : undefined;
if (testDatabase?.pathname !== '/nature_field_test' ||
    !['127.0.0.1', 'localhost'].includes(testDatabase.hostname) ||
    (process.env.BETTER_AUTH_SECRET?.length ?? 0) < 32) {
  throw new Error('Run staging smoke tests with the dedicated local test database and test auth secret.');
}

const port = Number(process.env.NF_E2E_PORT ?? 3110);
const baseURL = `http://127.0.0.1:${port}`;
process.env.BETTER_AUTH_URL = baseURL;

export default defineConfig({
  testDir: '.',
  testMatch: ['foundation.spec.ts', 'staging.spec.ts', 'platform.spec.ts', 'journeys.spec.ts'],
  outputDir: '../test-results/production-foundation',
  use: { baseURL, channel: process.env.CI ? undefined : 'chrome' },
  webServer: {
    command: 'npm run start:staging',
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { PORT: String(port), NODE_ENV: 'test' },
    url: `${baseURL}/api/foundation/v1/ready`,
    reuseExistingServer: false,
    timeout: 240000,
  },
});
