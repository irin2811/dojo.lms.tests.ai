import type { Page } from '@playwright/test';
import { CourseCard } from '../../components';
import { BasePage } from '../BasePage';
import { CatalogPageLocators } from './CatalogPageLocators';

export class CatalogPage extends BasePage {
  url = '/courses';

  readonly locators: CatalogPageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new CatalogPageLocators(page);
  }

  /**
   * Searches by title or description
   */
  async search(query: string): Promise<void> {
    await this.locators.searchInput.fill(query);
    await this.locators.searchButton.click();
    await this.page.waitForURL((url) => url.searchParams.get('q') === query);
  }

  async filterByCategory(category: string): Promise<void> {
    await this.locators.categorySelect.selectOption({ label: category });
    await this.locators.searchButton.click();
    await this.page.waitForURL(
      (url) => url.searchParams.get('category') === category,
    );
  }

  /** Searches by text within one category: both are sent in one form submit. */
  async searchWithCategory(query: string, category: string): Promise<void> {
    await this.locators.searchInput.fill(query);
    await this.locators.categorySelect.selectOption({ label: category });
    await this.locators.searchButton.click();
    await this.page.waitForURL(
      (url) =>
        url.searchParams.get('q') === query &&
        url.searchParams.get('category') === category,
    );
  }

  async resetFilters(): Promise<void> {
    await this.locators.resetLink.click();
    await this.page.waitForURL(/\/courses$/);
  }

  /** Exact title match: other tests create courses with similar titles. */
  courseByTitle(title: string): CourseCard {
    return new CourseCard(
      this.locators.courseCards.filter({
        has: this.page.getByRole('heading', { name: title, exact: true }),
      }),
    );
  }
}
