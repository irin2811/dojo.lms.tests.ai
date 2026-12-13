import type { Page, Response } from '@playwright/test';
import { BasePage } from '../BasePage';
import { SignUpPageLocators } from './SignUpPageLocators';

export type SignUpData = { name: string; email: string; password: string };

export type SignUpResult = { status: number; body: unknown };

export class SignUpPage extends BasePage {
  url = '/sign-up';

  readonly locators: SignUpPageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new SignUpPageLocators(page);
  }

  async fillForm(data: SignUpData): Promise<void> {
    await this.locators.nameInput.fill(data.name);
    await this.locators.emailInput.fill(data.email);
    await this.locators.passwordInput.fill(data.password);
  }

  /** Clicks the button only. Use it when the browser's validation blocks the request. */
  async submit(): Promise<void> {
    await this.locators.submitButton.click();
  }

  /** Fills the form, submits it and returns the API response (the new user's id is in the body). */
  async signUp(data: SignUpData): Promise<SignUpResult> {
    const isSignUp = (r: Response) =>
      new URL(r.url()).pathname === '/api/auth/sign-up' &&
      r.request().method() === 'POST';

    await this.fillForm(data);
    const responsePromise = this.page.waitForResponse(isSignUp);
    await this.submit();
    const response = await responsePromise;
    return { status: response.status(), body: await response.json() };
  }
}
