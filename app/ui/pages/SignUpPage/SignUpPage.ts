import type { Page, Response } from '@playwright/test';
import type { ApiResult, CreateUserData } from '../../../controllers';
import { BasePage } from '../BasePage';
import { SignUpPageLocators } from './SignUpPageLocators';

export class SignUpPage extends BasePage {
  url = '/sign-up';

  readonly locators: SignUpPageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new SignUpPageLocators(page);
  }

  async fillForm(data: CreateUserData): Promise<void> {
    await this.locators.nameInput.fill(data.name);
    await this.locators.emailInput.fill(data.email);
    await this.locators.passwordInput.fill(data.password);
  }

  /** Clicks the button only. Use it when the browser's validation blocks the request. */
  async submit(): Promise<void> {
    await this.locators.submitButton.click();
  }

  /** Fills the form, submits it and returns the API response (the new user's id is in the body). */
  async signUp(data: CreateUserData): Promise<ApiResult> {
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
