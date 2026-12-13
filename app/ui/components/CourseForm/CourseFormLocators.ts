import type { Locator } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class CourseFormLocators {
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly categoryInput: Locator;
  readonly publishedCheckbox: Locator;
  /** "Створити курс" on /admin/courses, "Зберегти курс" on /admin/courses/:id. */
  readonly submitButton: Locator;
  readonly successStatus: Locator;
  readonly errorAlert: Locator;

  constructor(root: Locator) {
    this.titleInput = root.getByLabel('Назва курсу', { exact: true });
    // getByRole, not getByLabel: the wrapping <label> text includes the textarea's content.
    this.descriptionInput = root.getByRole('textbox', {
      name: 'Опис курсу (Markdown)',
      exact: true,
    });
    this.categoryInput = root.getByLabel('Категорія', { exact: true });
    this.publishedCheckbox = root.getByLabel('Опубліковано', { exact: true });
    this.submitButton = root.locator('button[type="submit"]');
    this.successStatus = root.getByRole('status');
    this.errorAlert = root.getByRole('alert');
  }
}
