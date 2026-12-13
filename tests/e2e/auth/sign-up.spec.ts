import { createUniqueStudent } from '@data';
import { expect, test } from '@fixtures';
import type { UserResponse } from '@controllers';

// tsconfig has no DOM lib: the part of HTMLInputElement the checks read.
type InputWithValidity = {
  validity: { typeMismatch: boolean; tooShort: boolean };
};

test.describe('Sign up', () => {
  test('New user registers with valid data and lands on the dashboard', async ({
    page,
    signUpPage,
    dashboardPage,
    userCleanup,
  }) => {
    const data = createUniqueStudent();
    await signUpPage.open();
    await expect(signUpPage.locators.heading).toBeVisible();

    const { status, body } = await signUpPage.signUp(data);

    expect(status, JSON.stringify(body)).toBe(201);
    userCleanup((body as UserResponse).user.id); // before checks that can fail
    await expect(page).toHaveURL(dashboardPage.url);
    await expect(dashboardPage.locators.heading).toBeVisible();
    await expect(dashboardPage.locators.greeting).toContainText(
      `Вітаємо, ${data.name}.`,
    );
    await expect(dashboardPage.header.locators.userName).toHaveText(data.name);
  });

  test('Registration with an already registered email shows an error', async ({
    page,
    signUpPage,
    newStudent,
  }) => {
    const data = { ...createUniqueStudent(), email: newStudent.email };
    await signUpPage.open();

    const { status } = await signUpPage.signUp(data);

    expect(status).toBe(409);
    await expect(signUpPage.locators.errorAlert).toHaveText(
      'Цей email уже зареєстровано',
    );
    await expect(page).toHaveURL(signUpPage.url);
    await expect(signUpPage.header.locators.signInLink).toBeVisible();
  });

  test('Registration with an invalid email is blocked by the form', async ({
    page,
    signUpPage,
  }) => {
    const data = { ...createUniqueStudent(), email: 'student-at-dojo.test' };
    await signUpPage.open();

    await signUpPage.fillForm(data);
    await signUpPage.submit();

    // type="email": the browser does not send the form.
    expect(
      await signUpPage.locators.emailInput.evaluate(
        (input) =>
          (input as unknown as InputWithValidity).validity.typeMismatch,
      ),
    ).toBe(true);
    await expect(page).toHaveURL(signUpPage.url);
    await expect(signUpPage.header.locators.signInLink).toBeVisible();
  });

  test('Registration with a password shorter than 8 characters is blocked by the form', async ({
    page,
    signUpPage,
  }) => {
    const data = { ...createUniqueStudent(), password: 'Abc-123' }; // 7 characters
    await signUpPage.open();

    await signUpPage.fillForm(data);
    await signUpPage.submit();

    // minLength=8: the browser does not send the form.
    expect(
      await signUpPage.locators.passwordInput.evaluate(
        (input) => (input as unknown as InputWithValidity).validity.tooShort,
      ),
    ).toBe(true);
    await expect(page).toHaveURL(signUpPage.url);
    await expect(signUpPage.header.locators.signInLink).toBeVisible();
  });
});
