import { student } from '@data';
import { expect, test } from '@fixtures';

test.describe('Sign in', () => {
  test('Student signs in with valid credentials and goes to the dashboard', async ({
    page,
    signInPage,
    dashboardPage,
  }) => {
    await signInPage.open();
    await expect(page).toHaveURL(signInPage.url);
    await expect(signInPage.locators.heading).toBeVisible();

    await signInPage.signIn(student.email, student.password);

    await expect(page).toHaveURL(dashboardPage.url);
    await expect(dashboardPage.locators.heading).toBeVisible();
    await expect(dashboardPage.locators.greeting).toContainText(
      `Вітаємо, ${student.name}.`,
    );
  });
});
