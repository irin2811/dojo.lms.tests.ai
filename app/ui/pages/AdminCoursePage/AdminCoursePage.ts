import type { Page, Response } from '@playwright/test';
import { CourseForm } from '../../components';
import { BasePage } from '../BasePage';
import { AdminCoursePageLocators } from './AdminCoursePageLocators';

export type DeleteCourseResult = { status: number; confirmText: string };

export class AdminCoursePage extends BasePage {
  url = '/admin/courses';

  readonly locators: AdminCoursePageLocators;
  readonly settingsForm: CourseForm;

  constructor(page: Page) {
    super(page);
    this.locators = new AdminCoursePageLocators(page);
    this.settingsForm = new CourseForm(this.locators.settingsFormRoot);
  }

  async openById(courseId: string): Promise<void> {
    await this.page.goto(`${this.url}/${courseId}`);
  }

  /** Waits until the settings page of this course is open (fails on timeout otherwise). */
  async waitForOpened(courseId: string): Promise<void> {
    await this.page.waitForURL(`${this.url}/${courseId}`);
  }

  /** Goes back to the course list through "← Керування курсами". */
  async backToList(): Promise<void> {
    await this.locators.backLink.click();
  }

  /** Accepts the native confirm() and returns its text and the DELETE status. */
  async deleteCourse(): Promise<DeleteCourseResult> {
    const isDelete = (r: Response) =>
      /^\/api\/courses\/[^/]+$/.test(new URL(r.url()).pathname) &&
      r.request().method() === 'DELETE';

    let confirmText = '';
    this.page.once('dialog', async (dialog) => {
      confirmText = dialog.message();
      await dialog.accept();
    });
    const responsePromise = this.page.waitForResponse(isDelete);
    await this.locators.deleteCourseButton.click();
    const response = await responsePromise;
    return { status: response.status(), confirmText };
  }
}
