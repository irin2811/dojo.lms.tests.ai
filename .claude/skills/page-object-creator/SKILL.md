---
name: page-object-creator
description: Create or extend Page Objects and Components for the Dojo LMS Lite Playwright project in this repo, using a component-based structure (app/ui/pages, app/ui/components, app/ui/modals only if the app gets a real dialog) and composition. Use when the user asks for a new page class, page methods or locators, or for a reusable UI block (header navigation, course card, dashboard course card, chapter sidebar, exercise card, homework item, form feedback), or when a page object duplicates locators that belong to a shared block.
---

# Page Object creator (component-based)

The Dojo LMS Lite UI is built from repeated blocks: every page has the same header navigation ("Головна навігація")
and footer, course cards (`article.card`) appear in the catalog and on the dashboard, the player has a chapter
sidebar and one card per exercise, and every form shows its result the same way (`role="alert"` / `role="status"`).
Model the UI the same way: **pages are composed of components**, and each block is described exactly once.

The app has **no modal dialogs**. Destructive admin actions ("Видалити курс", "Видалити розділ", "Відкликати доступ",
...) ask through the native `window.confirm`, which a page method handles with `page.once('dialog', ...)`.

The UI is in **Ukrainian**. Take exact texts, routes and rules from the `lms-business-context` skill.

Read the references in this skill's folder before writing code and match their style:

| File | Shows |
| --- | --- |
| `references/ExampleComponent.md` | `BaseComponent`, a singleton component (`Header`) and a repeatable one (`CourseCard`) |
| `references/ExampleModal.md` | Native `confirm()` dialogs, and the `BaseModal` pattern to use only if the app gets a real dialog |
| `references/ExamplePage.md` | `BasePage` with header/footer, a page that composes components, and a page action behind `confirm()` |
| `references/ExamplePageLocators.md` | Locators classes for pages (scoped to `page`) and components (scoped to `root`) |
| `references/component-catalog.md` | Known reusable blocks in this app with their roots, taken from the app source |

## Folder structure

```text
app/ui/
  components/
    BaseComponent.ts
    index.ts                      # barrel: BaseComponent + every component folder
    Header/
      Header.ts
      HeaderLocators.ts
      index.ts
    Footer/ ...
    CourseCard/ ...
    ChapterNav/ ...
    ExerciseCard/ ...
  modals/                         # only if the app gets a real <dialog>; none today
  pages/
    BasePage.ts                   # owns header + footer
    index.ts
    CoursePage/
      CoursePage.ts
      CoursePageLocators.ts
      CoursePage.types.ts         # optional, only when there are types
      index.ts
```

- One folder per class, named after the class: `<Name>.ts`, `<Name>Locators.ts`, optional `<Name>.types.ts`,
  `index.ts`. Pages end in `Page` (`SignInPage`, `SignUpPage`, `CatalogPage`, `CoursePage`, `DashboardPage`,
  `PlayerPage`, `AdminCoursesPage`, `AdminCoursePage`, `AdminChapterPage`), components have no suffix (`Header`,
  `CourseCard`, `ChapterNav`, `ExerciseCard`, `HomeworkItem`).
- Each layer has a barrel (`components/index.ts`, `pages/index.ts`) that re-exports its base class and every folder.
  Export types with `export type`.
- Path aliases in `tsconfig.json` (`compilerOptions.paths`): `"@pages": ["./app/ui/pages/index.ts"]`,
  `"@components": ["./app/ui/components/index.ts"]`. Add an alias only when the folder exists.

> **Current state of the repo (check before relying on the tree above):** the project layers do not exist yet:
> no `app/`, no `tests/fixtures/`, and `tsconfig.json` has an empty `paths`. The tree is the target design: create
> `BasePage`, a block, its base class, barrel and alias the first time a page needs them (see also the
> `playwright-project-structure` skill), and move duplicated locators into a component only when that is part of the
> task.

## Dependency rules (prevents import cycles)

```text
pages  ──►  components
```

- Pages may use components; components may use other components. **Never import upward** (a component never imports
  a page).
- Inside `app/ui`, import another layer through its barrel with a relative path (`../../components`). Inside a
  folder, import siblings directly (`./HeaderLocators`, `../BaseComponent`), never your own layer's barrel.
- Tests and fixtures may use the aliases (`@pages`, `@components`).

## When to extract a component

Extract when **any** of these is true:

1. The block appears on 2+ pages (header navigation, footer, form feedback).
2. The block repeats within one page (course cards, chapter links in the sidebar, exercise cards, homework items in
   "Домашні роботи", students in "Учасники").

Keep a locator in the page's own Locators class when it exists only on that page and does not repeat (for example
the "Записатися на курс" button or the "Новий курс" form). Do not create speculative components for single-use
elements.

If you touch a page that still holds a shared block's locators, move them into the component and keep the page's
public methods working by delegating; existing tests must not change unless the user asked for it. Mention any
remaining duplicates you saw in your reply instead of refactoring unrelated pages.

## Composition rules

- `BaseComponent` holds a `root: Locator`. Every locator of a component is built **from `root`**, never from `page`,
  so the same class works for any instance (the 3rd course card, the header on any page).
- Constructors:
  - **Singleton** components take `Page` and choose their own root:
    `super(page.getByRole('navigation', { name: 'Головна навігація' }))`.
  - **Repeatable** components take the `root: Locator` of one instance: `new CourseCard(cardLocator)`.
- `BasePage` creates `header` and `footer` once; every page inherits them
  (`dashboardPage.header.signOut()`, `expect(dashboardPage.header.locators.userName).toHaveText('Студент')`).
- A page exposes the singleton components it contains as **`readonly` public fields** named after the block in
  camelCase (`chapterNav`). Tests reach them through the page: `playerPage.chapterNav.openChapter('Підсумок курсу')`.
- Repeatable components are returned by **page methods**, not stored as fields, because the instance depends on data:
  `courseByTitle(title: string): CourseCard`, `exerciseByTitle(title: string): ExerciseCard`. The page keeps the list
  locator (`courseCards`) and narrows it with `.filter({ has: ... })`.
- Components are **not** registered as fixtures; they are reached through their owning page. Only pages go into
  `tests/fixtures/pages.ts`.
- Do not wrap a component method in a pass-through page method just to shorten the call. Add a page method only when
  it combines steps (open course → enroll → go to learning).

## Locators

- The app has **no `data-test` attributes**, but it has good accessible markup: labelled inputs, named landmarks
  (`navigation` "Головна навігація"), `role="tablist"` "Матеріали розділу" with tabs, `aria-current="page"` on the
  current chapter, `progress` with `aria-label="Прогрес: <title>"`, `role="alert"` for errors, `role="status"` for
  success ("Збережено") and exercise results. Prefer, in this order:
  1. `getByRole(role, { name, exact: true })` and `getByLabel(text, { exact: true })` with the exact Ukrainian text
  2. `getByText` for static text without a role
  3. semantic tags and stable classes from the app (`article.card`, `.chapter-nav`, `.badge`) for containers
- Leave the comment `// The app has no data-test attributes: roles, labels and Ukrainian texts are used.` at the top
  of each Locators class.
- Use `exact: true` where a name is a prefix of another ("Увійти" vs "Увійти для навчання", "Email" vs
  "Email студента").
- A form's `role="alert"` / `role="status"` must be scoped to that form, because one admin page can hold several forms.
- Locators classes contain only `readonly` `Locator` fields assigned in the constructor. Page locators take
  `page: Page`; component locators take `root: Locator`.
- Pages and components expose their locators as a **public** `readonly locators: <Name>Locators` field (never
  `private`), and `BaseComponent` exposes `readonly root`, so tests can assert on them.
- Name fields after element + kind: `enrollButton`, `emailInput`, `signOutButton`, `courseCards`, `errorAlert`.
- Value-dependent locators are not fields; keep the list and narrow it inside a method.
- Check `references/component-catalog.md` first; verify new roots live.

## Methods

- Name methods for what the user does: `signIn`, `enroll`, `openChapter`, `markAsRead`, `submitHomework`,
  `answerQuiz`, `runCode`, `deleteCourse`.
- **No assertions inside classes.** Pages, components and modals never import or call `expect` and have no
  `expect*` methods (`expectOpened`, `expectGreeting`, ...). Every check is written explicitly in the test, with
  web-first assertions (`toBeVisible`, `toHaveText`, `toContainText`, `toHaveCount`, `toHaveURL`,
  `toHaveAttribute`) on the class's public locators:
  ```ts
  await signInPage.signIn(student.email, student.password);

  await expect(page).toHaveURL(dashboardPage.url);
  await expect(dashboardPage.locators.heading).toBeVisible();
  await expect(dashboardPage.locators.greeting).toContainText(`Вітаємо, ${student.name}.`);
  ```
  The reader of a test must see what it checks without opening the page object.
- An action may wait for what the action itself needs before the next step can run (`await this.page.waitForURL(...)`
  after a redirect, `await locator.waitFor({ state: 'hidden' })`). That is synchronization, not a check: the test still
  asserts the outcome.
- Never return booleans from `isVisible()` for tests to assert; give the test the locator instead. Methods that read
  data (`getChaptersCount()`) return values, and the test asserts them.
- Methods behind `confirm()` register the handler **before** the click:
  `this.page.once('dialog', (dialog) => dialog.accept());`. Add a separate method (or a parameter) to dismiss it when a
  test needs that.
- Ids in routes are strings: `demo-playwright` for the seed course, UUIDs for everything else. Methods take the id as
  a parameter (`openById(courseId: string)`); never hardcode generated ids.
- Getters return what the UI shows: texts stay strings; progress and counts that tests compare are returned as numbers.
- No `waitForTimeout`, no `networkidle` (ESLint errors).
- Don't hardcode test data (users, emails, course titles) in page objects; tests pass it in from the test data layer.

## Workflow

1. Read `lms-business-context` for the area (routes, rules, exact texts).
2. Inspect the live page with `playwright-cli` (named session, e.g. `-s=po`, `close` it at the end). Its browser does
   not use `playwright.config.ts`, so pass the full URL (`http://127.0.0.1:3106/...`). If the app is not running, start
   it in the background from `../dojo.lms.lite` with `node scripts/e2e-server.mjs` and stop it afterwards. For a
   page that needs a role, sign in as that role in the CLI session (credentials in `.env`). Identify the blocks on the
   page and check which already exist in `app/ui/components/`. The app source in `../dojo.lms.lite/src/app` shows
   the exact markup when the snapshot is not enough.
3. Create missing components first (bottom-up): base class if missing → Locators → class → folder `index.ts` → layer
   barrel → tsconfig alias.
4. Create or update the page: Locators for page-only elements, `readonly` fields for composed blocks, methods.
   Update `app/ui/pages/index.ts`.
5. Register every **new page** in `tests/fixtures/pages.ts` (import, `PageFixtures` member, fixture); follow the
   `playwright-fixtures` skill. Components are not registered.
6. Run `npx tsc --noEmit` and `npx eslint app`. If a test uses the code, run
   `PLAYWRIGHT_HTML_OPEN=never npx playwright test <file> --project=chromium` and report the result; otherwise say the
   locators are unchecked against the live site.
7. Don't edit tests, unrelated pages or config unless the user asked. In your reply, list the components you created
   or reused, and any duplicates you noticed but left alone.
