import { adminStorageState } from '@data';
import { expect, test } from '@fixtures';

// DDT: one test per page. Each page must load without console errors.
const guestPages = [
  { name: 'Catalog', path: '/courses' },
  { name: 'Seed course', path: '/courses/demo-playwright' },
  { name: 'Sign in', path: '/sign-in' },
  { name: 'Sign up', path: '/sign-up' },
];

const adminPages = [
  { name: 'Admin courses', path: '/admin/courses' },
  { name: 'Admin seed course', path: '/admin/courses/demo-playwright' },
];

test.describe('Console errors: guest', () => {
  for (const { name, path } of guestPages) {
    test(`${name} page has no console errors`, async ({
      page,
      consoleErrors,
    }) => {
      await page.goto(path);

      await expect(page).toHaveURL(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(consoleErrors).toEqual([]);
    });
  }
});

test.describe('Console errors: admin', () => {
  test.use({ storageState: adminStorageState });

  for (const { name, path } of adminPages) {
    test(`${name} page has no console errors`, async ({
      page,
      consoleErrors,
    }) => {
      await page.goto(path);

      await expect(page).toHaveURL(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(consoleErrors).toEqual([]);
    });
  }
});
