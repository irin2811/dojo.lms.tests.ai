# Example — pages composed of components

## `app/ui/pages/BasePage.ts`

Header and footer are on every page, so `BasePage` creates them once.

```typescript
import type { Page } from '@playwright/test';
import { Footer, Header } from '../../components';

export abstract class BasePage {
  abstract url: string;

  readonly header: Header;
  readonly footer: Footer;

  constructor(protected readonly page: Page) {
    this.header = new Header(page);
    this.footer = new Footer(page);
  }

  async open(): Promise<void> {
    await this.page.goto(this.url);
  }
}
```

## `app/ui/pages/CoursePage/CoursePage.ts`

Public course page `/courses/:id`. Its sidebar has one of four states: guest "Увійти для навчання", not enrolled
"Записатися на курс", enrolled "Перейти до навчання", enrolled in a course without chapters "Ви записані на курс.".
Page-only elements stay in `CoursePageLocators`.

```typescript
import { expect, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { CoursePageLocators } from './CoursePageLocators';

export class CoursePage extends BasePage {
  url = '/courses';

  private readonly locators: CoursePageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new CoursePageLocators(page);
  }

  /** `demo-playwright` for the seed course; a UUID from the API for courses a test creates. */
  async openById(courseId: string): Promise<void> {
    await this.page.goto(`/courses/${courseId}`);
  }

  async enroll(): Promise<void> {
    await this.locators.enrollButton.click();
    await expect(this.locators.goToLearningLink).toBeVisible();
  }

  async goToLearning(): Promise<void> {
    await this.locators.goToLearningLink.click();
    await expect(this.page).toHaveURL(/\/learn\//);
  }

  async expectTitle(title: string): Promise<void> {
    await expect(this.locators.title).toHaveText(title);
  }

  async expectChapters(titles: string[]): Promise<void> {
    await expect(this.locators.chapterItems).toHaveText(titles.map((t, i) => `${String(i + 1).padStart(2, '0')} / ${t}`));
  }

  async expectEnrollButtonVisible(): Promise<void> {
    await expect(this.locators.enrollButton).toBeVisible();
  }

  async expectSignInToLearnVisible(): Promise<void> {
    await expect(this.locators.signInToLearnLink).toBeVisible();
  }

  async expectNoChaptersYet(): Promise<void> {
    await expect(this.locators.noChaptersMessage).toBeVisible();
  }
}
```

## `app/ui/pages/CatalogPage/CatalogPage.ts`

Listing page: repeatable components are returned by methods, built from a list locator.

```typescript
import { expect, type Page } from '@playwright/test';
import { CourseCard } from '../../components';
import { BasePage } from '../BasePage';
import { CatalogPageLocators } from './CatalogPageLocators';

export class CatalogPage extends BasePage {
  url = '/courses';

  private readonly locators: CatalogPageLocators;

  constructor(page: Page) {
    super(page);
    this.locators = new CatalogPageLocators(page);
  }

  async search(query: string): Promise<void> {
    await this.locators.searchInput.fill(query);
    await this.locators.searchButton.click();
    await expect(this.page).toHaveURL(/[?&]q=/);
  }

  async filterByCategory(category: string): Promise<void> {
    await this.locators.categorySelect.selectOption({ label: category });
    await this.locators.searchButton.click();
  }

  courseAt(index: number): CourseCard {
    return new CourseCard(this.locators.courseCards.nth(index));
  }

  /** Exact title match: other tests create courses with similar titles. */
  courseByTitle(title: string): CourseCard {
    return new CourseCard(
      this.locators.courseCards.filter({
        has: this.page.getByRole('heading', { name: title, exact: true }),
      }),
    );
  }

  async expectCoursesCount(count: number): Promise<void> {
    await expect(this.locators.courseCards).toHaveCount(count);
  }

  async expectEmpty(): Promise<void> {
    await expect(this.locators.emptyMessage).toBeVisible();
  }
}
```

The catalog is shared by tests that run in parallel and may hold courses from earlier runs, so assert **your**
course (`courseByTitle`) rather than exact counts, unless the search query makes the result unique.

## Usage in a test

```typescript
// tests/e2e/enrollment/student-enrolls-from-catalog.spec.ts
import { test } from '../../fixtures';

test.use({ userToLogin: 'fresh-student' });

test(
  '[E2E-NNNN] Student enrolls in a course from the catalog',
  { tag: ['@e2e', '@enrollment'] },
  async ({ testCourse, catalogPage, coursePage, dashboardPage }) => {
    await catalogPage.open();
    await catalogPage.search(testCourse.title);
    await catalogPage.courseByTitle(testCourse.title).open();

    await coursePage.enroll();

    await dashboardPage.header.openDashboard();
    await dashboardPage.courseByTitle(testCourse.title).expectProgress(0);
  },
);
```

- The header is reached through any page: `await coursePage.header.expectSignedInAs(currentUser.name)`.
- `testCourse` and `userToLogin` come from the fixtures (see the `playwright-fixtures` skill).

## Barrels

`app/ui/pages/CoursePage/index.ts`

```typescript
export { CoursePage } from './CoursePage';
```

`app/ui/pages/index.ts`

```typescript
export { BasePage } from './BasePage';
export { CatalogPage } from './CatalogPage';
export { CoursePage } from './CoursePage';
```

Register every new page in `tests/fixtures/pages.ts` (see the `playwright-fixtures` skill). Components are not
fixtures.
