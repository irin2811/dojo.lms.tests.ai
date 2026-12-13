import type { Page } from '@playwright/test';
import { BaseComponent } from '../BaseComponent';
import { HeaderLocators } from './HeaderLocators';

export class Header extends BaseComponent {
  readonly locators: HeaderLocators;

  constructor(page: Page) {
    super(page.getByRole('navigation', { name: 'Головна навігація' }));
    this.locators = new HeaderLocators(this.root);
  }

  async signOut(): Promise<void> {
    await this.locators.signOutButton.click();
  }
}
