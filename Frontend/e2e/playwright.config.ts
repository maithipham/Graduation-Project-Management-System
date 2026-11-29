import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env.e2e') });

export default defineConfig({
  testDir: './tests',
  globalSetup: './support/global-setup.ts',
  globalTeardown: './support/global-teardown.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // list: in tiến độ ra console; nfr-security-reporter: chỉ lấy case TC-SEC (5.4), không có case thì không ghi file
  reporter: [['list'], ['./reporters/nfr-security-reporter.ts']],
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'lecturer',
      testIgnore: /.*\.student\.spec\.ts/,
      use: {
        browserName: 'chromium',
        baseURL: 'http://localhost:5173',
      },
    },
    {
      name: 'student',
      testMatch: /.*\.student\.spec\.ts/,
      use: {
        browserName: 'chromium',
        baseURL: 'http://localhost:5174',
      },
    },
  ],
});
