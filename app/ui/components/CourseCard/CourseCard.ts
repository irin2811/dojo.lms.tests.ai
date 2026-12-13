import type { Locator } from '@playwright/test';
import { BaseComponent } from '../BaseComponent';
import { CourseCardLocators } from './CourseCardLocators';

/** A catalog card `article.card` on /courses. */
export class CourseCard extends BaseComponent {
  static readonly selector = 'article.card';

  readonly locators: CourseCardLocators;

  constructor(root: Locator) {
    super(root);
    this.locators = new CourseCardLocators(root);
  }

  async open(): Promise<void> {
    await this.locators.openLink.click();
  }
}
