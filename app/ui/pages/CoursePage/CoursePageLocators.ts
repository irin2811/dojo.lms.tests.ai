import type { Locator, Page } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class CoursePageLocators {
  /**
   * The course title. Any h1 in main, the 404 page too:
   * check it with toHaveText(title), not toBeVisible().
   */
  readonly heading: Locator;
  readonly noChaptersMessage: Locator;
  /** The app's 404 page: drafts and unknown ids. */
  readonly notFoundHeading: Locator;

  constructor(page: Page) {
    const main = page.getByRole('main');
    this.heading = main.getByRole('heading', { level: 1 });
    this.noChaptersMessage = main.getByText('Розділи ще готуються.');
    this.notFoundHeading = main.getByRole('heading', {
      name: 'Сторінку не знайдено',
      level: 1,
    });
  }
}
