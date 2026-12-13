import type { Locator, Response } from '@playwright/test';
import { BaseComponent } from '../BaseComponent';
import { CourseFormLocators } from './CourseFormLocators';

export type CourseFormData = {
  title: string;
  description: string;
  category: string;
  published: boolean;
};

export type CourseFormResult = { status: number; body: unknown };

/** The course form: "Новий курс" on /admin/courses and "Налаштування курсу" on /admin/courses/:id. */
export class CourseForm extends BaseComponent {
  readonly locators: CourseFormLocators;

  constructor(root: Locator) {
    super(root);
    this.locators = new CourseFormLocators(root);
  }

  async fill(data: Partial<CourseFormData>): Promise<void> {
    if (data.title !== undefined)
      await this.locators.titleInput.fill(data.title);
    if (data.description !== undefined)
      await this.locators.descriptionInput.fill(data.description);
    if (data.category !== undefined)
      await this.locators.categoryInput.fill(data.category);
    if (data.published !== undefined)
      await this.locators.publishedCheckbox.setChecked(data.published);
  }

  /** Clicks the button and returns the API response: POST /api/courses (201 { id }) or PATCH /api/courses/:id (200). */
  async submit(): Promise<CourseFormResult> {
    const isSave = (r: Response) =>
      /^\/api\/courses(\/[^/]+)?$/.test(new URL(r.url()).pathname) &&
      ['POST', 'PATCH'].includes(r.request().method());

    const responsePromise = this.page.waitForResponse(isSave);
    await this.locators.submitButton.click();
    const response = await responsePromise;
    return { status: response.status(), body: await response.json() };
  }
}
