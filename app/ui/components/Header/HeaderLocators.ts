import type { Locator } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class HeaderLocators {
  readonly signInLink: Locator;
  readonly dashboardLink: Locator;
  readonly userName: Locator;
  readonly signOutButton: Locator;

  constructor(root: Locator) {
    this.signInLink = root.getByRole('link', { name: 'Увійти', exact: true });
    this.dashboardLink = root.getByRole('link', {
      name: 'Моє навчання',
      exact: true,
    });
    this.userName = root.locator('.username');
    this.signOutButton = root.getByRole('button', {
      name: 'Вийти',
      exact: true,
    });
  }
}
