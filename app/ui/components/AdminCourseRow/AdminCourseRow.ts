import type { Locator } from '@playwright/test';
import { BaseComponent } from '../BaseComponent';
import { AdminCourseRowLocators } from './AdminCourseRowLocators';

/** One row of "Усі курси" on /admin/courses: title link + status badge. */
export class AdminCourseRow extends BaseComponent {
  readonly locators: AdminCourseRowLocators;

  constructor(root: Locator) {
    super(root);
    this.locators = new AdminCourseRowLocators(root);
  }

  async open(): Promise<void> {
    await this.locators.titleLink.click();
  }
}
