import { student } from '@data';
import { test } from '@fixtures';

test.describe('Sign in', () => {
  test(
    'Student signs in with valid credentials and goes to the dashboard',
    async ({ signInPage, dashboardPage }) => {
      await signInPage.open();
      await signInPage.expectOpened();

      await signInPage.signIn(student.email, student.password);

      await dashboardPage.expectOpened();
      await dashboardPage.expectGreeting(student.name);
    },
  );
});
