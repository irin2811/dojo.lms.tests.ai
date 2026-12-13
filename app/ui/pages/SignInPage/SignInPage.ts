import { expect, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { SignInPageLocators } from './SignInPageLocators';

export class SignInPage extends BasePage {
  url = '/sign-in';

  private readonly locators: SignInPageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new SignInPageLocators(page);
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.locators.emailInput.fill(email);
    await this.locators.passwordInput.fill(password);
    await this.locators.submitButton.click();
  }

  async expectOpened(): Promise<void> {
    await expect(this.page).toHaveURL(this.url);
    await expect(this.locators.heading).toBeVisible();
  }
}
