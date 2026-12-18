import type { Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { CoursePageLocators } from './CoursePageLocators';

/** Public course page /courses/:id. */
export class CoursePage extends BasePage {
  url = '/courses'; // prefix: the page itself is /courses/:id, open it with openById()

  readonly locators: CoursePageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new CoursePageLocators(page);
  }

  async openById(courseId: string): Promise<void> {
    await this.page.goto(`${this.url}/${courseId}`);
  }
}
