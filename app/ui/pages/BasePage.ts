import type { Page } from '@playwright/test';
import { Header } from '../components';

export class BasePage {
  url!: string;

  readonly header: Header;

  constructor(protected readonly page: Page) {
    this.header = new Header(page);
  }

  async open(): Promise<void> {
    await this.page.goto(this.url);
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }
}
