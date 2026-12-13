import { test as base } from '@playwright/test';
import { UserController } from '@controllers';
import { adminStorageState, createUniqueStudent, type TestUser } from '@data';

type ApiFixtures = {
  userController: UserController;
  newStudent: TestUser & { id: string };
  /** Register the id of a user the test created; it is deleted after the test. */
  userCleanup: (userId: string) => void;
};

type ApiWorkerFixtures = {
  /** Own context with the saved ADMIN session (tests/setup/auth.setup.ts): setup and cleanup only. */
  adminUserController: UserController;
};

export const test = base.extend<ApiFixtures, ApiWorkerFixtures>({
  userController: async ({ request, baseURL }, use) => {
    if (!baseURL) throw new Error('baseURL is not set in playwright.config.ts');
    await use(new UserController(request, baseURL));
  },

  adminUserController: [
    async ({ playwright }, use, workerInfo) => {
      const baseURL = workerInfo.project.use.baseURL;
      if (!baseURL)
        throw new Error('baseURL is not set in playwright.config.ts');
      const context = await playwright.request.newContext({
        baseURL,
        storageState: adminStorageState,
      });
      await use(new UserController(context, baseURL));
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  userCleanup: async ({ adminUserController }, use) => {
    const ids: string[] = [];
    await use((id) => ids.push(id));
    for (const id of ids.reverse()) {
      await adminUserController.deleteUser(id);
    }
  },

  newStudent: async ({ playwright, baseURL, adminUserController }, use) => {
    if (!baseURL) throw new Error('baseURL is not set in playwright.config.ts');
    const data = createUniqueStudent();

    const context = await playwright.request.newContext({ baseURL });
    const { user } = await new UserController(context, baseURL).createUser(
      data,
    );
    await context.dispose();

    await use({ ...data, id: user.id });

    await adminUserController.deleteUser(user.id);
  },
});
