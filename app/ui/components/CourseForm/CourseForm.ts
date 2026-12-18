import type { Locator, Response } from '@playwright/test';
import type { ApiResult, CourseData } from '../../../controllers';
import { BaseComponent } from '../BaseComponent';
import { CourseFormLocators } from './CourseFormLocators';

/** The course form: "Новий курс" on /admin/courses and "Налаштування курсу" on /admin/courses/:id. */
export class CourseForm extends BaseComponent {
  readonly locators: CourseFormLocators;

  constructor(root: Locator) {
    super(root);
    this.locators = new CourseFormLocators(root);
  }

  async fill(data: Partial<CourseData>): Promise<void> {
    if (data.title !== undefined)
      await this.locators.titleInput.fill(data.title);
    if (data.description !== undefined)
      await this.locators.descriptionInput.fill(data.description);
    if (data.category !== undefined)
      await this.locators.categoryInput.fill(data.category);
    if (data.published !== undefined)
      await this.locators.publishedCheckbox.setChecked(data.published);
  }

  async submit(): Promise<ApiResult> {
    const isSave = (r: Response) =>
      /^\/api\/courses(\/[^/]+)?$/.test(new URL(r.url()).pathname) &&
      ['POST', 'PATCH'].includes(r.request().method());

    const responsePromise = this.page.waitForResponse(isSave);
    await this.locators.submitButton.click();
    const response = await responsePromise;
    return { status: response.status(), body: await response.json() };
  }
}
