---
name: playwright-fixtures
description: Create, extend and use Playwright test fixtures in this repo (tests/fixtures/) for Dojo LMS Lite. Use when the user asks for a fixture, when a new Page Object is created (it MUST be registered in tests/fixtures/pages.ts), when a test needs setup/teardown shared across tests (sign-in as admin / student / fresh student via storage state, admin API controllers, test courses, chapters, exercises and users created and deleted through the API, test data), or when tests build page objects by hand with `new XPage(page)`.
---

# Playwright fixtures

Fixtures give each test a fresh, isolated environment and replace `beforeEach`/`afterEach` boilerplate and
`new XPage(page)` calls inside tests. Official docs: https://playwright.dev/docs/test-fixtures — check them
whenever you are unsure about an API (scope, `auto`, `option`, `mergeTests`, teardown order). Do not guess.

App facts the fixtures rely on (details in the `lms-business-context` skill):
- The session is the cookie `dojo_session`; the role is taken only from it.
- Every API mutation needs `Content-Type: application/json` (Playwright sets it for `data: {...}`) **and**
  `Origin: http://127.0.0.1:3106`, otherwise 403 "Неприпустиме джерело запиту". Playwright does not send `Origin`,
  so every API context sets it in `extraHTTPHeaders`.
- `POST /api/auth/sign-up` creates the user **and** signs them in; the response has `user.id`.
  `DELETE /api/users/:userId` (admin) deletes the user with all their sessions, enrollments, progress, attempts and
  homework. It was added in app commit `e36ab35`: if the local `../dojo.lms.lite` is older, it answers 404, so update
  the clone. Fresh users still need unique emails, because tests run in parallel.
- Courses, chapters, exercises and files can be deleted by an admin; deleting a course deletes all its data.
- `npx playwright test` starts the app on a fresh temporary SQLite, but reuses an already running server, which may
  hold data from earlier runs.

## Layout

```
tests/fixtures/
  pages.ts        # page-object fixtures (one per Page Object) + re-exported `expect`
  auth.ts         # `userToLogin` option, `currentUser`, `storageState` override (API sign-in)
  api.ts          # `adminRequest` (own admin session) + controllers on it: `courseController`, `userController`, ...
  data.ts         # `testCourse` (+ chapters, exercises as needed): created via the admin API, deleted after the test
  index.ts        # mergeTests(...) of all the files above — tests import from here
tests/e2e/data/   # test data exported via `@data`: `adminUser`, `seedStudent`, `createUniqueStudent()`, ...
```

> **Current state of the repo:** none of these files exist yet (no `tests/fixtures/`, no `app/`, empty tsconfig
> `paths`). The layout and the examples below are the target design: create a file the first time a test needs it,
> together with its alias (`@fixtures`, `@pages`, `@api`, `@data`). Once a file exists, extend it instead of
> creating a parallel one.

Tests import `test` and `expect` from the merged index, never from `@playwright/test` or from a single fixture file.
Specs live in `tests/e2e/<area>/`, so:

```ts
import { test, expect } from '../../fixtures'; // or: from '@fixtures'
```

## MANDATORY: register every new Page Object

Whenever a Page Object is created in `app/ui/pages/` — including via the `page-object-creator` skill —
add it to `tests/fixtures/pages.ts` in the same change. Components (`app/ui/components/`) are NOT registered: tests
reach them through their owning page (`playerPage.chapterNav`, `coursePage.header`). No page object is finished until
this is done. Three edits:

1. Add `XPage` to the import list from the pages barrel: `import { ..., XPage } from '../../app/ui/pages';`
   (export it from `app/ui/pages/index.ts` first).
2. Add `xPage: XPage;` to the `PageFixtures` type.
3. Add the fixture to `base.extend<PageFixtures>({ ... })`:
   ```ts
   xPage: async ({ page }, use) => {
     await use(new XPage(page));
   },
   ```

Rules:
- Fixture name = class name with a lowercase first letter (`AdminCoursePage` → `adminCoursePage`).
- Keep the type members and fixtures in the same order — append at the end.
- Read `tests/fixtures/pages.ts` first; if the fixture already exists, do not duplicate it.
- Keep `export { expect } from '@playwright/test';` at the bottom of the file.
- If the Page Object needs more than `page` (e.g. a controller), add that fixture to the destructured arguments
  instead of constructing dependencies in the test.
- After registering, if tests in `tests/` still do `new XPage(page)` for this class, mention it to the user; migrate
  them only if asked or if they are part of the current task.

## Authentication

- A test or describe chooses who the browser is with the option `userToLogin`:
  `'admin'` (seed admin from `.env`), `'student'` (seed student from `.env`), `'fresh-student'` (a new student with a
  unique email, signed up through the API for this test and deleted through the admin API after it), or `null`
  (default: guest).
  ```ts
  test.use({ userToLogin: 'fresh-student' });
  ```
- Prefer `'fresh-student'` over `'student'`: the seed student is shared by parallel tests and its enrollment state is
  not guaranteed. Use `'student'` only for read-only checks.
- `currentUser` gives the test the signed-in user (`{ id?, name, email, password, role }`) or `null` for a guest, e.g. to
  assert the name in the header or to grant that student access as admin.
- `auth.ts` overrides the built-in `storageState`: it signs `currentUser` in with `POST /api/auth/sign-in` in a
  standalone request context (with `Origin`), and passes that context's `storageState()` (the `dojo_session` cookie)
  to the browser. Sign-in is a fast local call, so the state is not cached on disk; the DB is new on every server
  start anyway.
- Sign in through the UI only in tests whose subject is sign-in or sign-up.

## Writing fixtures

Shape: `name: async ({ deps }, use) => { /* setup */ await use(value); /* teardown */ }`

- **Setup before `use`, teardown after it.** Code after `await use(...)` runs even when the test fails, but if a
  setup step can throw halfway, wrap the resource in `try { await use(x) } finally { await x.dispose() }` (see
  `references/fixtures-example.md`).
- **Declare dependencies by destructuring.** A fixture can request other fixtures (`page`, `context`, `request`,
  `baseURL`, `playwright`, or your own). Playwright runs only the fixtures a test or its dependencies actually use,
  and resolves order itself — never call one fixture from another by hand.
- **Sessions.** The browser's session is the `dojo_session` cookie. Admin setup and teardown run in their own
  request context (`adminRequest`), so they never change who the browser is. Use `context.request` only when an API call
  must act as the browser's user (for example, a student's attempt), and pass the `Origin` header yourself there.
- **Unique data.** Every created entity gets a unique name: `` `Курс ${Date.now()}-${testInfo.workerIndex}` `` or a
  helper from `@data`. Tests run in parallel (`fullyParallel: true`).
- **Type everything.** Put every custom fixture in a `type XFixtures = { ... }` and pass it to `base.extend<...>`.
  A fixture that only does setup/teardown has type `void`.
- **Isolation.** Default scope is `'test'`: a fresh instance per test. Use worker scope only for expensive, read-only
  or stateless things, with the tuple form and a second generic: `base.extend<TestFixtures, WorkerFixtures>({ x: [async ({}, use) => { ... }, { scope: 'worker' }] })`.
  A worker fixture cannot depend on test-scoped ones (`page`, `context`).
- **Auto fixtures** (`[async ({}, use) => {...}, { auto: true }]`) run for every test without being requested. Use
  sparingly (global logging, cleanup); they hide behavior.
- **Fixture options** (`[defaultValue, { option: true }]`) let a project or `test.use({ ... })` override a value
  (`userToLogin`).
- **Overriding built-ins** (`page`, `context`, `request`, `baseURL`, `storageState`): define a fixture with the same
  name in `extend`. It may destructure the original of the same name. `auth.ts` overrides `storageState` this way.
- **Titles and steps.** Optionally pass `{ title: '...', box: true }` or use `test.step` inside the fixture for
  readable reports; not required.
- No `waitForTimeout`, no assertions inside fixtures unless that is the fixture's explicit purpose (checking that
  a setup request succeeded is such a purpose: fail early with the response text).

## Composing fixture files

- Independent concerns: one `base.extend` per file, each extending `base`, combined with `mergeTests` in
  `tests/fixtures/index.ts`. When you add a file, append it to the existing call — keep all current entries.
- Dependent concerns: a file extends the `test` of the file whose fixtures it needs. Here this is one chain:
  `api.ts` (`adminRequest`, controllers) ← `auth.ts` (a fresh student is deleted through `userController`)
  ← `data.ts` (`testCourse` needs `courseController`). Merge only the **end** of a chain, never a file together
  with a file it extends, so no fixture is defined twice:
  ```ts
  import { mergeTests } from '@playwright/test';
  import { test as pagesTest } from './pages';
  import { test as dataTest } from './data'; // includes auth.ts and api.ts

  export const test = mergeTests(pagesTest, dataTest);
  export { expect } from '@playwright/test';
  ```
- A new file that needs admin API or auth fixtures extends the end of the chain (and replaces it in `index.ts`);
  an independent one (for example console-error collection) extends `base` and is appended to `mergeTests`.
- New page fixtures always go to `tests/fixtures/pages.ts`, never to `index.ts`.

## Data and secrets

- Users come from `tests/e2e/data/users.ts` via `@data`: `adminUser` and `seedStudent` read `ADMIN_EMAIL` /
  `ADMIN_PASSWORD` and `STUDENT_EMAIL` / `STUDENT_PASSWORD` from `.env` (`playwright.config.ts` loads `dotenv`);
  `createUniqueStudent()` builds a new unique student. Never hardcode credentials.
- Seed content that is always there (course `demo-playwright` "Перші кроки в автоматизації") may be read but not
  changed. Anything a test changes, it creates itself through a fixture and deletes in teardown.
- Never hardcode generated ids (course and chapter UUIDs); take them from the fixture's value.
- Prefer API setup over driving the UI in `beforeEach`; use the UI only for the behaviour under test.

## Workflow

1. Read `tests/fixtures/` (if it exists), the relevant `app/ui/pages/` and `app/api/` files, and
   `lms-business-context` for the endpoints. Reuse existing fixtures.
2. Make the edit (new fixture, or the three-step page registration above).
3. Run `npx tsc --noEmit` and, if tests use the fixture,
   `PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium <spec>`. Report results faithfully; if tests
   were not run, say so.
4. Update affected tests only when asked or when they are the task. Do not change config.

## Reference

`references/fixtures-example.md` has complete examples in this repo's style: (1) the one-fixture-per-page-object
pattern of `tests/fixtures/pages.ts`, (2) the admin API fixtures with a `finally` teardown, (3) `userToLogin` /
`currentUser` / `storageState` in `auth.ts`, with the fresh student deleted after the test, (4) a test-data fixture
that creates and deletes a course.
