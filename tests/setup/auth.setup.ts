import { existsSync } from 'node:fs';
import { test as setup, expect } from '@playwright/test';
import { UserController } from '@controllers';
import { admin, adminStorageState } from '@data';

// Signs in as admin only when the saved session is missing or no longer valid
setup('admin session', async ({ playwright, request, baseURL }) => {
  if (!baseURL) throw new Error('baseURL is not set in playwright.config.ts');

  if (existsSync(adminStorageState)) {
    const savedAdminRequest = await playwright.request.newContext({
      baseURL,
      storageState: adminStorageState,
    });
    const testRequestFromAdmin = await savedAdminRequest.get('/api/admin/courses');
    await savedAdminRequest.dispose();
    if (testRequestFromAdmin.status() === 200) return;
  }

  await new UserController(request, baseURL).loginAsUser(
    admin.email,
    admin.password,
  );
  const testResponse = await request.get('/api/admin/courses');
  expect(testResponse.status(), await testResponse.text()).toBe(200);
  await request.storageState({ path: adminStorageState });
});
