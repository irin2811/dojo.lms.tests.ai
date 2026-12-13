import type { Locator, Page } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class AdminCoursesPageLocators {
  readonly heading: Locator;
  readonly courseRows: Locator;
  readonly emptyMessage: Locator;
  readonly newCourseForm: Locator;

  constructor(page: Page) {
    const main = page.getByRole('main');
    this.heading = page.getByRole('heading', {
      name: 'Керування курсами',
      level: 1,
    });
    const allCourses = main.locator('section.panel', {
      has: page.getByRole('heading', { name: 'Усі курси', level: 2 }),
    });
    this.courseRows = allCourses.getByRole('listitem');
    this.emptyMessage = allCourses.getByText('Створіть перший курс.');
    this.newCourseForm = main
      .locator('section.panel', {
        has: page.getByRole('heading', { name: 'Новий курс', level: 2 }),
      })
      .locator('form');
  }
}
