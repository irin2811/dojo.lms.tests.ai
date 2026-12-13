import type { Locator } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class CourseCardLocators {
  readonly category: Locator;
  readonly titleLink: Locator;
  readonly description: Locator;
  readonly chaptersCount: Locator;
  readonly openLink: Locator;

  constructor(root: Locator) {
    this.category = root.locator('.badge');
    this.titleLink = root.getByRole('heading', { level: 2 }).getByRole('link');
    this.description = root.locator('p.muted');
    this.chaptersCount = root.getByText(/^Розділів: \d+$/);
    this.openLink = root.getByRole('link', { name: 'Відкрити →', exact: true });
  }
}
