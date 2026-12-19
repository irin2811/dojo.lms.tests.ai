import type { Page } from '@playwright/test';
import { AdminCourseRow, CourseForm } from '../../components';
import { BasePage } from '../BasePage';
import { AdminCoursesPageLocators } from './AdminCoursesPageLocators';

export class AdminCoursesPage extends BasePage {
  url = '/admin/courses';

  readonly locators: AdminCoursesPageLocators;
  readonly newCourseForm: CourseForm;

  constructor(page: Page) {
    super(page);
    this.locators = new AdminCoursesPageLocators(page);
    this.newCourseForm = new CourseForm(this.locators.newCourseFormRoot);
  }

  /** Waits until the course list is open (fails on timeout otherwise). */
  async waitForOpened(): Promise<void> {
    await this.page.waitForURL(this.url);
  }

  /** Exact title match: other tests create courses with similar titles. */
  courseRow(title: string): AdminCourseRow {
    return new AdminCourseRow(
      this.locators.courseRows.filter({
        has: this.page.getByRole('link', { name: title, exact: true }),
      }),
    );
  }
}
