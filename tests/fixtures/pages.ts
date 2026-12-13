import { test as base } from '@playwright/test';
import {
  AdminCoursePage,
  AdminCoursesPage,
  CatalogPage,
  CoursePage,
  DashboardPage,
  SignInPage,
  SignUpPage,
} from '@pages';

type PageFixtures = {
  signInPage: SignInPage;
  signUpPage: SignUpPage;
  dashboardPage: DashboardPage;
  catalogPage: CatalogPage;
  coursePage: CoursePage;
  adminCoursesPage: AdminCoursesPage;
  adminCoursePage: AdminCoursePage;
};

export const test = base.extend<PageFixtures>({
  signInPage: async ({ page }, use) => {
    await use(new SignInPage(page));
  },
  signUpPage: async ({ page }, use) => {
    await use(new SignUpPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  catalogPage: async ({ page }, use) => {
    await use(new CatalogPage(page));
  },
  coursePage: async ({ page }, use) => {
    await use(new CoursePage(page));
  },
  adminCoursesPage: async ({ page }, use) => {
    await use(new AdminCoursesPage(page));
  },
  adminCoursePage: async ({ page }, use) => {
    await use(new AdminCoursePage(page));
  },
});

export { expect } from '@playwright/test';
