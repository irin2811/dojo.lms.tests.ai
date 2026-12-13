import { test as base } from '@playwright/test';
import { DashboardPage, SignInPage } from '@pages';

type PageFixtures = {
  signInPage: SignInPage;
  dashboardPage: DashboardPage;
};

export const test = base.extend<PageFixtures>({
  signInPage: async ({ page }, use) => {
    await use(new SignInPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
});

export { expect } from '@playwright/test';
