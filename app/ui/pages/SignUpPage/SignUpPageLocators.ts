import type { Locator, Page } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class SignUpPageLocators {
  readonly heading: Locator;
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    const form = page.getByRole('main').locator('form');
    this.heading = page.getByRole('heading', {
      name: 'Створити обліковий запис',
      level: 1,
    });
    this.nameInput = form.getByLabel('Ім’я', { exact: true });
    this.emailInput = form.getByLabel('Email', { exact: true });
    this.passwordInput = form.getByLabel('Пароль', { exact: true });
    this.submitButton = form.getByRole('button', {
      name: 'Зареєструватися',
      exact: true,
    });
    this.errorAlert = form.getByRole('alert');
  }
}
