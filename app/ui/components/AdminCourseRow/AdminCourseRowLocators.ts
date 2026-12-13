import type { Locator } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class AdminCourseRowLocators {
  readonly titleLink: Locator;
  /** "Опубліковано" or "Чернетка". */
  readonly statusBadge: Locator;

  constructor(root: Locator) {
    this.titleLink = root.getByRole('link');
    this.statusBadge = root.locator('.badge');
  }
}
