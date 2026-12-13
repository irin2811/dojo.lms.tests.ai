import type { Page } from '@playwright/test';

export class BasePage {
  url!: string;

  constructor(protected readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto(this.url);
  }
}
