import type { Locator } from '@playwright/test';

export class AdminCourseRowLocators {
  readonly titleLink: Locator;
  /** "Опубліковано" or "Чернетка". */
  readonly statusBadge: Locator;

  constructor(root: Locator) {
    this.titleLink = root.getByRole('link');
    this.statusBadge = root.locator('.badge');
  }
}
