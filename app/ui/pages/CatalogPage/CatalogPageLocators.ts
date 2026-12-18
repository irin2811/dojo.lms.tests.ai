import type { Locator, Page } from '@playwright/test';
import { CourseCard } from '../../components';

export class CatalogPageLocators {
  readonly heading: Locator;
  readonly searchInput: Locator;
  readonly categorySelect: Locator;
  readonly searchButton: Locator;
  readonly resetLink: Locator;
  readonly courseCards: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    const main = page.getByRole('main');
    const filters = main.locator('form.filters');
    this.heading = page.getByRole('heading', { name: 'Курси', level: 1 });
    this.searchInput = filters.getByLabel('Пошук', { exact: true });
    this.categorySelect = filters.getByRole('combobox', {
      name: 'Категорія',
      exact: true,
    });
    this.searchButton = filters.getByRole('button', {
      name: 'Знайти',
      exact: true,
    });
    this.resetLink = filters.getByRole('link', {
      name: 'Скинути',
      exact: true,
    });
    this.courseCards = main.locator(CourseCard.selector);
    this.emptyMessage = main.getByText(
      'Курсів не знайдено. Спробуйте інший запит.',
    );
  }
}
