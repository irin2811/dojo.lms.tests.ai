import type { Locator, Page } from '@playwright/test';

export class DashboardPageLocators {
  readonly heading: Locator;
  readonly greeting: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', {
      name: 'Моє навчання',
      level: 1,
    });
    this.greeting = page.getByRole('main').getByText('Вітаємо,');
  }
}
