import { SESSION_COOKIE, student } from '@data';
import { expect, test } from '@fixtures';

test.describe('Sign in', () => {
  test('Student signs in with valid credentials and goes to the dashboard', async ({
    page,
    context,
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

    const cookies = await context.cookies();
    const session = cookies.find((cookie) => cookie.name === SESSION_COOKIE);
    expect(session).toMatchObject({
      value: expect.stringMatching(/^[a-f0-9]{64}$/),
      path: '/',
      httpOnly: true, // not readable from page JavaScript
      sameSite: 'Lax',
    });
  });
});
