# Example — components

Roots and texts taken from the app source (`../dojo.lms.lite/src/app/layout.tsx`, `src/app/courses/page.tsx`).
Verify them live before relying on them.

## `app/ui/components/BaseComponent.ts`

```typescript
import type { Locator, Page } from '@playwright/test';

export abstract class BaseComponent {
  /** Public: tests assert on it, e.g. `await expect(page.header.root).toBeVisible()`. */
  constructor(readonly root: Locator) {}

  protected get page(): Page {
    return this.root.page();
  }
}
```

## Singleton component — `app/ui/components/Header/`

The header navigation `nav[aria-label="Головна навігація"]`:

```text
nav "Головна навігація"
  link "dojo.lmslite"                 → /courses (logo)
  link "Курси"
  guest:     link "Увійти", link "Зареєструватися"
  signed in: link "Моє навчання", (ADMIN) link "Керування курсами",
             span.username "<name>", button "Вийти" (form → POST /api/auth/sign-out, then /sign-in)
```

`HeaderLocators.ts`

```typescript
import type { Locator } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class HeaderLocators {
  readonly coursesLink: Locator;
  readonly signInLink: Locator;
  readonly signUpLink: Locator;
  readonly dashboardLink: Locator;
  readonly adminLink: Locator;
  readonly userName: Locator;
  readonly signOutButton: Locator;

  constructor(root: Locator) {
    this.coursesLink = root.getByRole('link', { name: 'Курси', exact: true });
    this.signInLink = root.getByRole('link', { name: 'Увійти', exact: true });
    this.signUpLink = root.getByRole('link', { name: 'Зареєструватися', exact: true });
    this.dashboardLink = root.getByRole('link', { name: 'Моє навчання', exact: true });
    // Rendered for ADMIN only.
    this.adminLink = root.getByRole('link', { name: 'Керування курсами', exact: true });
    this.userName = root.locator('.username');
    this.signOutButton = root.getByRole('button', { name: 'Вийти', exact: true });
  }
}
```

`Header.ts`

```typescript
import type { Page } from '@playwright/test';
import { BaseComponent } from '../BaseComponent';
import { HeaderLocators } from './HeaderLocators';

export class Header extends BaseComponent {
  readonly locators: HeaderLocators;

  constructor(page: Page) {
    super(page.getByRole('navigation', { name: 'Головна навігація' }));
    this.locators = new HeaderLocators(this.root);
  }

  async openDashboard(): Promise<void> {
    await this.locators.dashboardLink.click();
  }

  async openAdmin(): Promise<void> {
    await this.locators.adminLink.click();
  }

  async signOut(): Promise<void> {
    await this.locators.signOutButton.click();
    await this.page.waitForURL(/\/sign-in$/);
  }
}
```

Checks live in the test:

```typescript
await expect(dashboardPage.header.locators.userName).toHaveText(student.name);
await expect(dashboardPage.header.locators.adminLink).toBeHidden(); // "Керування курсами" is ADMIN only
```

`index.ts`

```typescript
export { Header } from './Header';
```

## Repeatable component — `app/ui/components/CourseCard/`

The catalog card `article.card` on `/courses`. The page owns the list; one class instance = one card.

```text
article.card
  span.badge                 "<category>" (or "Навчання")
  h2 > link                  "<course title>"           → /courses/:id
  p.muted                    description, first 160 chars
  .card-bottom
    span.mono                "Розділів: N"
    link                     "Відкрити →"
```

The dashboard card is also `article.card` but has different content (status badge "Завершено" / "У процесі",
"Завершено розділів: X / Y", `progress` "Прогрес: <title>", "Продовжити →"), so it is a separate component,
`DashboardCourseCard`, with the same shape.

`CourseCardLocators.ts`

```typescript
import type { Locator } from '@playwright/test';

// The app has no data-test attributes: roles, labels and Ukrainian texts are used.
export class CourseCardLocators {
  readonly category: Locator;
  readonly titleLink: Locator;
  readonly chaptersCount: Locator;
  readonly openLink: Locator;

  constructor(root: Locator) {
    this.category = root.locator('.badge');
    this.titleLink = root.getByRole('heading', { level: 2 }).getByRole('link');
    this.chaptersCount = root.getByText(/^Розділів: \d+$/);
    this.openLink = root.getByRole('link', { name: 'Відкрити →', exact: true });
  }
}
```

`CourseCard.ts`

```typescript
import type { Locator } from '@playwright/test';
import { BaseComponent } from '../BaseComponent';
import { CourseCardLocators } from './CourseCardLocators';

export class CourseCard extends BaseComponent {
  /** Selector of one card: pages use it to build their list locator. */
  static readonly selector = 'article.card';

  readonly locators: CourseCardLocators;

  constructor(root: Locator) {
    super(root);
    this.locators = new CourseCardLocators(root);
  }

  async open(): Promise<void> {
    await this.locators.openLink.click();
  }

  async getChaptersCount(): Promise<number> {
    const text = await this.locators.chaptersCount.innerText();
    return Number(text.match(/\d+/)?.[0] ?? 0);
  }
}
```

In the test:

```typescript
const card = catalogPage.courseByTitle(testCourse.title);
await expect(card.locators.category).toHaveText(testCourse.category);
await expect(card.locators.chaptersCount).toHaveText('Розділів: 2');
```

## `app/ui/components/index.ts`

```typescript
export { BaseComponent } from './BaseComponent';
export { Header } from './Header';
export { Footer } from './Footer';
export { CourseCard } from './CourseCard';
```
