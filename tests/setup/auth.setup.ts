import { existsSync } from 'node:fs';
import { test as setup, expect } from '@playwright/test';
import { UserController } from '@controllers';
import { admin, adminStorageState } from '@data';

// Signs in as admin only when the saved session is missing or no longer valid
// (for example, the app was restarted with a fresh database). The app allows
// 20 sign-ins per email in 15 minutes, so reusing the session matters.
setup('admin session', async ({ playwright, request, baseURL }) => {
  if (!baseURL) throw new Error('baseURL is not set in playwright.config.ts');

  if (existsSync(adminStorageState)) {
    const saved = await playwright.request.newContext({
      baseURL,
      storageState: adminStorageState,
    });
    const probe = await saved.get('/api/admin/courses');
    await saved.dispose();
    if (probe.status() === 200) return;
  }

  await new UserController(request, baseURL).loginAsUser(
    admin.email,
    admin.password,
  );
  const probe = await request.get('/api/admin/courses');
  expect(probe.status(), await probe.text()).toBe(200);
  await request.storageState({ path: adminStorageState });
});
