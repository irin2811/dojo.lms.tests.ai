# Example — Locators classes

Two kinds, same shape: only `readonly` `Locator` fields assigned in the constructor.

## Page locators — scoped to `page`

Only elements that belong to this page and do not repeat. Shared blocks (header, course cards, exercise cards) live
in their components.

```typescript
import type { Locator, Page } from '@playwright/test';
import { CourseCard } from '../../components';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class CatalogPageLocators {
  readonly heading: Locator;
  readonly searchInput: Locator;
  readonly categorySelect: Locator;
  readonly searchButton: Locator;
  readonly resetLink: Locator;
  readonly courseCards: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: 'Курси', level: 1 });
    this.searchInput = page.getByRole('searchbox', { name: 'Пошук' });
    this.categorySelect = page.getByLabel('Категорія');
    this.searchButton = page.getByRole('button', { name: 'Знайти', exact: true });
    this.resetLink = page.getByRole('link', { name: 'Скинути', exact: true });
    // List of cards; one card = one CourseCard instance (built in the page method).
    this.courseCards = page.getByRole('main').locator(CourseCard.selector);
    this.emptyMessage = page.getByText('Курсів не знайдено. Спробуйте інший запит.');
  }
}
```

```typescript
import type { Locator, Page } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class CoursePageLocators {
  readonly backLink: Locator;
  readonly title: Locator;
  readonly chapterItems: Locator;
  readonly noChaptersMessage: Locator;
  readonly signInToLearnLink: Locator;
  readonly enrollButton: Locator;
  readonly goToLearningLink: Locator;

  constructor(page: Page) {
    this.backLink = page.getByRole('link', { name: '← Усі курси' });
    this.title = page.getByRole('heading', { level: 1 });
    // Items under "Програма курсу": "01 / <title>" (a link only when enrolled).
    this.chapterItems = page.getByRole('main').locator('ol.list > li');
    this.noChaptersMessage = page.getByText('Розділи ще готуються.');
    this.signInToLearnLink = page.getByRole('link', { name: 'Увійти для навчання' });
    this.enrollButton = page.getByRole('button', { name: 'Записатися на курс' });
    this.goToLearningLink = page.getByRole('link', { name: 'Перейти до навчання' });
  }
}
```

```typescript
import type { Locator, Page } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class SignInPageLocators {
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly signUpLink: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    const form = page.getByRole('main').locator('form');
    this.heading = page.getByRole('heading', { name: 'Увійти до навчання' });
    this.emailInput = form.getByLabel('Email', { exact: true });
    this.passwordInput = form.getByLabel('Пароль', { exact: true });
    // exact: the header also has a link "Увійти" (guest).
    this.submitButton = form.getByRole('button', { name: 'Увійти', exact: true });
    this.signUpLink = page.getByRole('link', { name: 'Створити обліковий запис' });
    // Server error of this form, e.g. a wrong password.
    this.errorAlert = form.getByRole('alert');
  }
}
```

## Component locators — scoped to `root`

Never use `page` here: everything is relative to the component's root so the class works for any instance.

```typescript
import type { Locator } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
// Root: one exercise card in the "Вправи" tab of the player (article.panel with an h3 title).
export class ExerciseCardLocators {
  readonly title: Locator;
  readonly passedBadge: Locator;
  readonly quizOptions: Locator;
  readonly codeEditor: Locator;
  readonly checkAnswerButton: Locator;
  readonly runTestsButton: Locator;
  readonly result: Locator;
  readonly error: Locator;

  constructor(root: Locator) {
    this.title = root.getByRole('heading', { level: 3 });
    this.passedBadge = root.getByText('✓ Виконано');
    this.quizOptions = root.getByRole('group', { name: 'Оберіть відповідь' }).getByRole('radio');
    this.codeEditor = root.getByRole('textbox', { name: 'JavaScript' });
    this.checkAnswerButton = root.getByRole('button', { name: 'Перевірити відповідь' });
    this.runTestsButton = root.getByRole('button', { name: 'Запустити тести' });
    this.result = root.getByRole('status');
    this.error = root.getByRole('alert');
  }
}
```
