import { expect, test } from '@fixtures';

test.describe('Sign out', () => {
  test('Signed-in student signs out and loses access to the dashboard', async ({
    page,
    signInPage,
    dashboardPage,
    newStudent,
  }) => {
    await signInPage.open();
    await signInPage.signIn(newStudent.email, newStudent.password);
    await expect(page).toHaveURL(dashboardPage.url);
    await expect(dashboardPage.header.locators.userName).toHaveText(
      newStudent.name,
    );

    await dashboardPage.header.signOut();

    await expect(page).toHaveURL(signInPage.url);
    await expect(signInPage.locators.heading).toBeVisible();
    await expect(signInPage.header.locators.signInLink).toBeVisible();
    await expect(signInPage.header.locators.signOutButton).toBeHidden();
    await expect(signInPage.header.locators.userName).toBeHidden();

    await dashboardPage.open();

    await expect(page).toHaveURL(signInPage.url);
    await expect(signInPage.locators.heading).toBeVisible();
  });
});
