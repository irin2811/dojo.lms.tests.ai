# Fixture examples (match this repo: paths are relative to `tests/fixtures/`)

These are the target design; the files do not exist yet. Controllers (`AuthController`, `CourseController`,
`UserController`) are described in the `api-controller-creator` skill.

Dependency chain (one line, so no fixture is defined twice in `mergeTests`):

```text
api.ts (adminRequest, controllers) ──► auth.ts (userToLogin, currentUser, storageState) ──► data.ts (testCourse)
pages.ts (page objects)            ──┐
data.ts                            ──┴► index.ts: mergeTests(pagesTest, dataTest)
```

## 0. Test data (`tests/e2e/data/users.ts`, exported via `@data`)

```ts
export type Role = 'ADMIN' | 'STUDENT';

export interface User {
  id?: string; // known for users created by a test
  name: string;
  email: string;
  password: string;
  role: Role;
}

function fromEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`${key} is not set in .env`);
  return value;
}

export const adminUser: User = {
  name: 'Адміністратор',
  email: fromEnv('ADMIN_EMAIL'),
  password: fromEnv('ADMIN_PASSWORD'),
  role: 'ADMIN',
};

export const seedStudent: User = {
  name: 'Студент',
  email: fromEnv('STUDENT_EMAIL'),
  password: fromEnv('STUDENT_PASSWORD'),
  role: 'STUDENT',
};

/** A new student, unique across parallel workers. Name 2–80 chars, password 8–128 chars. */
export function createUniqueStudent(): User {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: `Студент ${id}`,
    email: `student-${id}@dojo.test`,
    password: fromEnv('TEST_USER_PASSWORD'),
    role: 'STUDENT',
  };
}
```

## 1. One fixture per Page Object (`tests/fixtures/pages.ts`)

```ts
import { test as base } from '@playwright/test';
import { CatalogPage, CoursePage, SignInPage } from '../../app/ui/pages';

type PageFixtures = {
  signInPage: SignInPage;
  catalogPage: CatalogPage;
  coursePage: CoursePage;
};

const test = base.extend<PageFixtures>({
  signInPage: async ({ page }, use) => {
    await use(new SignInPage(page));
  },
  catalogPage: async ({ page }, use) => {
    await use(new CatalogPage(page));
  },
  coursePage: async ({ page }, use) => {
    await use(new CoursePage(page));
  },
});

export { test };
export { expect } from '@playwright/test';
```

Only pages are registered. Components are reached through their page (`playerPage.chapterNav`).

## 2. Admin API in its own session (`tests/fixtures/api.ts`)

The admin context is separate from the browser, so setup and teardown never change who the browser is. It sends the
`Origin` header that every API mutation needs.

```ts
import { test as base, type APIRequestContext } from '@playwright/test';
import { AuthController, CourseController, UserController } from '@api';
import { adminUser } from '@data';

type ApiFixtures = {
  adminRequest: APIRequestContext;
  courseController: CourseController;
  userController: UserController;
};

export const test = base.extend<ApiFixtures>({
  adminRequest: async ({ playwright, baseURL }, use) => {
    const request = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL! } });
    try {
      await new AuthController(request).signIn(adminUser.email, adminUser.password);
      await use(request);
    } finally {
      await request.dispose();
    }
  },
  courseController: async ({ adminRequest }, use) => {
    await use(new CourseController(adminRequest));
  },
  userController: async ({ adminRequest }, use) => {
    await use(new UserController(adminRequest));
  },
});
```

## 3. Who the browser is (`tests/fixtures/auth.ts`)

```ts
import { AuthController } from '@api';
import { adminUser, createUniqueStudent, seedStudent, type User } from '@data';
import { test as apiTest } from './api';

export type UserToLogin = 'admin' | 'student' | 'fresh-student' | null;

type AuthOptions = { userToLogin: UserToLogin };
type AuthFixtures = { currentUser: User | null };

export const test = apiTest.extend<AuthOptions & AuthFixtures>({
  userToLogin: [null, { option: true }],

  currentUser: async ({ userToLogin, playwright, baseURL, userController }, use) => {
    if (userToLogin === null) return use(null);
    if (userToLogin === 'admin') return use(adminUser);
    if (userToLogin === 'student') return use(seedStudent);

    // 'fresh-student': sign up through the API, delete through the admin API after the test.
    const user = createUniqueStudent();
    const request = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL! } });
    let id: string;
    try {
      ({ id } = await new AuthController(request).signUp(user.name, user.email, user.password));
    } finally {
      await request.dispose();
    }
    try {
      await use({ ...user, id });
    } finally {
      await userController.deleteUser(id); // also removes enrollments, progress, attempts, homework
    }
  },

  storageState: async ({ currentUser, playwright, baseURL, storageState }, use) => {
    if (!currentUser) return use(storageState); // guest
    const request = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL! } });
    try {
      await new AuthController(request).signIn(currentUser.email, currentUser.password);
      await use(await request.storageState()); // carries the dojo_session cookie
    } finally {
      await request.dispose();
    }
  },
});
```

`userController` is requested by `currentUser` even for `'admin'`, `'student'` and guests; it only signs the admin in
through the API, which is fast. If that ever matters, move the deletion into a separate fixture.

## 4. Test data created and deleted per test (`tests/fixtures/data.ts`)

```ts
import { test as authTest } from './auth';

export interface TestCourse {
  id: string;
  title: string;
}

type DataFixtures = { testCourse: TestCourse };

export const test = authTest.extend<DataFixtures>({
  testCourse: async ({ courseController }, use, testInfo) => {
    const title = `Курс ${Date.now()}-${testInfo.workerIndex}`;
    const id = await courseController.createCourse({
      title,
      description: 'Курс для автотесту',
      category: 'Автотести',
      published: true,
    });
    try {
      await use({ id, title });
    } finally {
      // Deleting a course also deletes its chapters, exercises, enrollments, progress, homework and files.
      await courseController.deleteCourse(id);
    }
  },
});
```

Chapters and exercises follow the same pattern (`testChapter` depends on `testCourse`; the course deletion covers its
teardown). `PATCH` saves the full form: send every field you want to keep.

## 5. `tests/fixtures/index.ts`

```ts
import { mergeTests } from '@playwright/test';
import { test as pagesTest } from './pages';
import { test as dataTest } from './data'; // includes auth.ts and api.ts

export const test = mergeTests(pagesTest, dataTest);
export { expect } from '@playwright/test';
```

## Using fixtures in a spec

```ts
// tests/e2e/enrollment/student-enrolls-in-a-course.spec.ts
import { expect, test } from '../../fixtures';

test.use({ userToLogin: 'fresh-student' });

test(
  '[E2E-NNNN] Student enrolls in a published course',
  { tag: ['@e2e', '@enrollment'] },
  async ({ testCourse, currentUser, coursePage }) => {
    await coursePage.openById(testCourse.id);
    await expect(coursePage.header.locators.userName).toHaveText(currentUser!.name);
    await coursePage.enroll();
    await expect(coursePage.locators.goToLearningLink).toBeVisible();
  },
);
```
