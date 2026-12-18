import { test as base, type APIRequestContext } from '@playwright/test';
import {
  CourseController,
  UserController,
  type Course,
  type CourseData,
} from '@controllers';
import {
  adminStorageState,
  createUniqueCourse,
  createUniqueStudent,
  type TestUser,
} from '@data';

type ApiFixtures = {
  userController: UserController;
  newStudent: TestUser & { id: string };
  /** `newStudent`, signed in through the API: its session cookie is added to the browser. */
  signedInStudent: TestUser & { id: string };
  /** Register the id of a user the test created; it is deleted after the test. */
  userCleanup: (userId: string) => void;
  /** Creates a course through the admin API (published by default); it is deleted after the test. */
  createCourse: (overrides?: Partial<CourseData>) => Promise<Course>;
  /** Register the id of a course the UI created; it is deleted after the test. */
  courseCleanup: (courseId: string) => void;
  /** CourseController on the test's own `request` context, which is not signed in. */
  guestCourseController: CourseController;
};

type ApiWorkerFixtures = {
  /** Own API context with the saved ADMIN session (tests/setup/auth.setup.ts): setup and cleanup only. */
  adminRequest: APIRequestContext;
  adminUserController: UserController;
  courseController: CourseController;
};

function requireBaseURL(baseURL: string | undefined): string {
  if (!baseURL) throw new Error('baseURL is not set in playwright.config.ts');
  return baseURL;
}

export const test = base.extend<ApiFixtures, ApiWorkerFixtures>({
  userController: async ({ request, baseURL }, use) => {
    await use(new UserController(request, requireBaseURL(baseURL)));
  },

  adminRequest: [
    async ({ playwright }, use, workerInfo) => {
      const context = await playwright.request.newContext({
        baseURL: requireBaseURL(workerInfo.project.use.baseURL),
        storageState: adminStorageState,
      });
      await use(context);
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  adminUserController: [
    async ({ adminRequest }, use, workerInfo) => {
      const baseURL = requireBaseURL(workerInfo.project.use.baseURL);
      await use(new UserController(adminRequest, baseURL));
    },
    { scope: 'worker' },
  ],

  courseController: [
    async ({ adminRequest }, use, workerInfo) => {
      const baseURL = requireBaseURL(workerInfo.project.use.baseURL);
      await use(new CourseController(adminRequest, baseURL));
    },
    { scope: 'worker' },
  ],

  userCleanup: async ({ adminUserController }, use) => {
    const ids: string[] = [];
    await use((id) => ids.push(id));
    for (const id of ids.reverse()) {
      await adminUserController.deleteUser(id);
    }
  },

  newStudent: async ({ playwright, baseURL, adminUserController }, use) => {
    const url = requireBaseURL(baseURL);
    const data = createUniqueStudent();

    const context = await playwright.request.newContext({ baseURL: url });
    const { user } = await new UserController(context, url).createUser(data);
    await context.dispose();

    await use({ ...data, id: user.id });

    await adminUserController.deleteUser(user.id);
  },

  signedInStudent: async (
    { playwright, baseURL, context, newStudent },
    use,
  ) => {
    const url = requireBaseURL(baseURL);

    // Sign in through the API in a separate request context...
    const apiContext = await playwright.request.newContext({ baseURL: url });
    await new UserController(apiContext, url).loginAsUser(
      newStudent.email,
      newStudent.password,
    );
    const { cookies } = await apiContext.storageState();
    await apiContext.dispose();

    // ...and give its session cookie to the browser: the page opens already signed in.
    await context.addCookies(cookies);

    await use(newStudent);
  },

  guestCourseController: async ({ request, baseURL }, use) => {
    await use(new CourseController(request, requireBaseURL(baseURL)));
  },

  courseCleanup: async ({ courseController }, use) => {
    const ids: string[] = [];
    await use((id) => ids.push(id));
    for (const id of ids.reverse()) {
      // 404 = the test already deleted it. Deleting a course deletes its chapters, files and results.
      const { status, body } = await courseController.tryDeleteCourse(id);
      if (status !== 200 && status !== 404) {
        throw new Error(
          `Course ${id} cleanup failed: ${status} ${JSON.stringify(body)}`,
        );
      }
    }
  },

  createCourse: async ({ courseController, courseCleanup }, use) => {
    await use(async (overrides = {}) => {
      const data = createUniqueCourse(overrides);
      const id = await courseController.createCourse(data);
      courseCleanup(id);
      return { ...data, id };
    });
  },
});
