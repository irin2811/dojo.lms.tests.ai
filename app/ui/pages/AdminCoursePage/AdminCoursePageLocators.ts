import type { Locator, Page } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class AdminCoursePageLocators {
  /** The course title. */
  readonly heading: Locator;
  readonly backLink: Locator;
  readonly settingsForm: Locator;
  /** Shown only for a published course. */
  readonly viewCourseLink: Locator;
  readonly deleteCourseButton: Locator;

  constructor(page: Page) {
    const main = page.getByRole('main');
    this.heading = main.getByRole('heading', { level: 1 });
    this.backLink = main.getByRole('link', { name: '← Керування курсами' });
    this.settingsForm = main
      .locator('section.panel', {
        has: page.getByRole('heading', {
          name: 'Налаштування курсу',
          level: 2,
        }),
      })
      .locator('form');
    this.viewCourseLink = main.getByRole('link', {
      name: 'Переглянути курс',
      exact: true,
    });
    this.deleteCourseButton = main.getByRole('button', {
      name: 'Видалити курс',
      exact: true,
    });
  }
}
