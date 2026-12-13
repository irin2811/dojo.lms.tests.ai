import type { Locator, Page } from '@playwright/test';

export class SignInPageLocators {
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;

  constructor(page: Page) {
    const form = page.getByRole('main').locator('form');
    this.heading = page.getByRole('heading', {
      name: 'Увійти до навчання',
      level: 1,
    });
    this.emailInput = form.getByLabel('Email', { exact: true });
    this.passwordInput = form.getByLabel('Пароль', { exact: true });
    this.submitButton = form.getByRole('button', {
      name: 'Увійти',
      exact: true,
    });
  }
}
