import { chromium, request as playwrightRequest } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAccessTokenCookie, getApiBaseUrl, loginPostman } from './api';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const E2E_ROOT = path.resolve(__dirname, '..');

const ROLES: Array<{ key: string; envVar: string; fileName: string }> = [
  { key: 'ADMIN', envVar: 'E2E_EMAIL_ADMIN', fileName: 'admin.json' },
  { key: 'HEAD_OF_MAJOR', envVar: 'E2E_EMAIL_HEAD_OF_MAJOR', fileName: 'head_of_major.json' },
  { key: 'SUPERVISOR', envVar: 'E2E_EMAIL_SUPERVISOR', fileName: 'supervisor.json' },
  { key: 'STUDENT', envVar: 'E2E_EMAIL_STUDENT', fileName: 'student.json' },
];

export default async function globalSetup(): Promise<void> {
  dotenv.config({ path: path.join(E2E_ROOT, '.env.e2e') });

  const apiUrl = getApiBaseUrl();
  const authDir = path.join(E2E_ROOT, '.auth');
  fs.mkdirSync(authDir, { recursive: true });

  const apiContext = await playwrightRequest.newContext();
  const browser = await chromium.launch();

  try {
    for (const role of ROLES) {
      const email = process.env[role.envVar]?.trim();
      if (!email) {
        console.warn(`[global-setup] Bỏ qua role ${role.key} vì ${role.envVar} đang trống.`);
        continue;
      }

      const loginResult = await loginPostman(apiContext, email);
      const context = await browser.newContext();
      try {
        await context.addCookies([buildAccessTokenCookie(loginResult.token, apiUrl)]);
        await context.storageState({ path: path.join(authDir, role.fileName) });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
    await apiContext.dispose();
  }
}
