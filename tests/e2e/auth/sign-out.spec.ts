import { SESSION_COOKIE } from '@data';
import { expect, test } from '@fixtures';

test.describe('Sign out', () => {
  test('Signed-in student signs out and loses access to the dashboard', async ({
    page,
    context,
    signInPage,
    dashboardPage,
    signedInStudent,
  }) => {
    // Signed in through the API: no sign-in form, the session cookie is already in the browser.
    const cookieNames = async () =>
      (await context.cookies()).map((cookie) => cookie.name);
    expect(await cookieNames()).toContain(SESSION_COOKIE);

    await dashboardPage.open();
    await expect(page).toHaveURL(dashboardPage.url);
    await expect(dashboardPage.header.locators.userName).toHaveText(
      signedInStudent.name,
    );

    await dashboardPage.header.signOut();

    await expect(page).toHaveURL(signInPage.url);
    await expect(signInPage.locators.heading).toBeVisible();
    await expect(signInPage.header.locators.signInLink).toBeVisible();
    await expect(signInPage.header.locators.signOutButton).toBeHidden();
    await expect(signInPage.header.locators.userName).toBeHidden();
    expect(await cookieNames()).not.toContain(SESSION_COOKIE);

    await dashboardPage.open();

    await expect(page).toHaveURL(signInPage.url);
    await expect(signInPage.locators.heading).toBeVisible();
  });
});
