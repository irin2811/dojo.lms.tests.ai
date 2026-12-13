import { expect, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { DashboardPageLocators } from './DashboardPageLocators';

export class DashboardPage extends BasePage {
  url = '/dashboard';

  private readonly locators: DashboardPageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new DashboardPageLocators(page);
  }

  async expectOpened(): Promise<void> {
    await expect(this.page).toHaveURL(this.url);
    await expect(this.locators.heading).toBeVisible();
  }

  async expectGreeting(userName: string): Promise<void> {
    await expect(this.locators.greeting).toContainText(`Вітаємо, ${userName}.`);
  }
}
