---
name: playwright-network
description: Rules for page.waitForResponse / page.waitForRequest in this repo's Playwright tests for Dojo LMS Lite. Use when generating or fixing a test that must confirm a background API request finished (sign-in, enroll, save a course or chapter, quiz or code attempt, mark as read, homework submit or review, file upload), check its status or JSON body or error message, check what the browser sent, or capture the id of an entity the UI created so a fixture can delete it in teardown (cleanup).
---

# Network waits: waitForResponse / waitForRequest

Docs: [page.waitForResponse](https://playwright.dev/docs/api/class-page#page-wait-for-response),
[page.waitForRequest](https://playwright.dev/docs/api/class-page#page-wait-for-request). Check them when unsure.

## How the app talks to the server

Every form in Dojo LMS Lite (`RemoteForm`, `src/components/ui/remote-form.tsx`) sends `fetch` with
`Content-Type: application/json` to `/api/...`, then shows the result in the form: `role="alert"` with the server's
`error` message, or `role="status"` "Збережено", and refreshes the page (`router.refresh()`); some forms redirect
(sign-in → `/dashboard`, sign-out → `/sign-in`). Exercise attempts post to `.../exercises/:exerciseId/attempt` and show
the result in the exercise card's `role="status"`. Status codes and messages are in the `lms-business-context`
skill.

## When to use which

| Need | Use |
|---|---|
| Request finished + status / JSON body (e.g. the new course `id`) | `page.waitForResponse(predicate)` |
| What the browser **sent** (e.g. `{ answer: 0 }`, `{ code, passed }`, `{ done: true }`) | `page.waitForRequest(predicate)` → `request.postDataJSON()` |
| Both | `waitForResponse`, then `response.request()` gives you the request |
| Only "the UI updated" ("Збережено", alert text, new card) | No network wait. Use a web-first assertion on the UI |

## Rules

1. **Start waiting before the action.** Create the promise, do the action, then await the promise. Never
   `await page.waitForResponse(...)` after a click, because the response may already be gone.
   ```ts
   const responsePromise = this.page.waitForResponse(isEnroll);
   await this.locators.enrollButton.click();
   const response = await responsePromise;
   ```
2. **Make the predicate narrow:** check the path and the method with a function:
   `new URL(r.url()).pathname === `/api/courses/${courseId}/enroll` && r.request().method() === 'POST'`. Ids are
   UUIDs, so match a path pattern with a RegExp when the id is not known yet
   (`/^\/api\/courses\/[^/]+\/chapters$/`). Remember that the page itself also loads `/courses/...` routes (RSC);
   always include the `/api/` prefix and the method. **Do not filter by status in the predicate.** A 500 would then
   end in a timeout instead of a clear failure. Assert the status after the wait.
3. **Assert in this order (in the test):** status (`expect(status, body).toBe(201)`), then the body with
   `toMatchObject` (only the fields you care about), then the UI with web-first assertions. A finished request does
   not prove the UI rendered it: `router.refresh()` re-renders after the response.
4. **Big or slow requests:** pass `{ timeout: 30_000 }` to the wait (file upload up to 5 MiB). A CODE attempt runs the
   tests in the browser first (up to 5 s) and only then posts the result, so its wait needs more than 5 s. Never use
   `waitForTimeout` or `networkidle` (ESLint errors on `networkidle`).
5. **The wait lives in the page object, the assertions live in the test.** The action method that triggers the
   request owns the wait and returns what the test needs (`{ status, body }`, the sent payload, the new id). It never
   calls `expect` (see the `page-object-creator` skill). Tests never call `page.waitForResponse` themselves, but they
   assert the returned status and body explicitly.
6. Use **one wait per expected request**. A form that redirects after success (sign-in, creating a course in the admin
   UI) fires the API call and then a navigation: wait for the API response for data, and assert the URL with
   `toHaveURL` for the navigation.
7. **Security checks belong to the API layer.** "The quiz answer is not sent to the student" is checked with the API
   (`GET /api/courses/:courseId/chapters/:chapterId` as a student → no `answer` field), not by sniffing the page.
8. Do not mock with `page.route` unless the test asks for it (for example "network error" UI scenarios). This repo
   tests the real app started by `playwright.config.ts`.

## Example: confirm the request and its data

Enrolling sends `POST /api/courses/:courseId/enroll` with an empty JSON body and gets `200 { ok: true }`; the page then
shows "Перейти до навчання". Taken from the app source, not yet verified live.

```ts
// app/ui/pages/CoursePage/CoursePage.ts (fragment)
async enroll(): Promise<{ status: number; body: string }> {
  const isEnroll = (r: Response) =>
    /^\/api\/courses\/[^/]+\/enroll$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST';

  const responsePromise = this.page.waitForResponse(isEnroll);
  await this.locators.enrollButton.click();
  const response = await responsePromise;
  return { status: response.status(), body: await response.text() };
}
```

```ts
// in the test
const { status, body } = await coursePage.enroll();
expect(status, body).toBe(200);
await expect(coursePage.locators.goToLearningLink).toBeVisible(); // UI check after the data check
```

Quiz attempt: what was sent and what came back.

```ts
// app/ui/components/ExerciseCard/ExerciseCard.ts (fragment)
async answerQuiz(optionText: string): Promise<{ sent: unknown; status: number }> {
  const isAttempt = (r: Response) =>
    /\/api\/courses\/[^/]+\/chapters\/[^/]+\/exercises\/[^/]+\/attempt$/.test(new URL(r.url()).pathname) &&
    r.request().method() === 'POST';

  await this.locators.quizOptions.filter({ hasText: optionText }).check();
  const responsePromise = this.page.waitForResponse(isAttempt);
  await this.locators.checkAnswerButton.click();
  const response = await responsePromise;
  return { sent: response.request().postDataJSON(), status: response.status() }; // sent = { answer: <index> }
}
```

If a test needs the response data, return a typed value from the action and export the type from the page or
component folder's `index.ts`.

## Cleanup: capture the created id, delete it in teardown

Most test data is created by fixtures through the admin API and deleted by them (`testCourse`, fresh students; see
the `playwright-fixtures` skill), so a test does not need to clean it up. When the **UI** creates the entity under
test (an admin creates a course, chapter or exercise through the forms, or a student signs up through `/sign-up`),
use this pattern:

1. The page-object action reads the new id from the response (`POST /api/courses` → `201 { id }`; sign-up →
   `201 { user: { id } }`) and returns it. A missing id is a broken precondition, so the action may throw
   (`if (!id) throw new Error(...)`); the status and UI checks stay in the test.
2. The test passes that id to a **cleanup fixture**. The fixture deletes everything after `use()`, even when the
   test failed.
3. Teardown calls the admin API (`courseController`, `userController` on the admin session from
   `tests/fixtures/api.ts`). Put the delete call in an `app/api/` controller (skill `api-controller-creator`).

```ts
// tests/fixtures/cleanup.ts  (extends the end of the fixture chain, see the playwright-fixtures skill)
import { test as dataTest } from './data';

type CleanupFixtures = { courseCleanup: (courseId: string) => void };

export const test = dataTest.extend<CleanupFixtures>({
  courseCleanup: async ({ courseController }, use) => {
    const ids: string[] = [];
    await use((id) => ids.push(id));
    for (const id of ids.reverse()) {
      await courseController.deleteCourse(id); // asserts 200 inside; cascades to chapters, exercises, files
    }
  },
});
```

```ts
// tests/e2e/courses/admin-creates-a-course.spec.ts
import { expect, test } from '../../fixtures';

test.use({ userToLogin: 'admin' });

test('[E2E-NNNN] Admin creates a draft course', { tag: ['@e2e', '@courses', '@admin'] }, async ({ adminCoursesPage, courseCleanup }) => {
  const title = `Курс ${Date.now()}`;
  await adminCoursesPage.open();
  const courseId = await adminCoursesPage.createCourse({ title, published: false });
  courseCleanup(courseId); // register right after creation, before any assertion that can fail
  const row = adminCoursesPage.courseRow(title);
  await expect(row).toBeVisible();
  await expect(row).toContainText('Чернетка');
});
```

(`AdminCoursesPage.createCourse`, `AdminCoursesPage.courseRow`, `courseCleanup` and `CourseController.deleteCourse` may not exist yet — create
them with the `page-object-creator`, `playwright-fixtures` and `api-controller-creator` skills.)

Rules for cleanup:

- Register the id **right after** it is captured, before any assertion that can fail.
- Teardown deletes in reverse order (LIFO) and asserts every delete. A cleanup that fails silently leaves dirty
  data behind.
- A deleted course takes its chapters, exercises, enrollments, progress, homework and files with it; don't delete
  them one by one. A deleted user takes their sessions, enrollments, progress, attempts and homework.
- User deletion (`DELETE /api/users/:userId`) exists since app commit `e36ab35`. If the local `../dojo.lms.lite` is
  older, it returns 404: update the clone instead of skipping the cleanup.
- Never delete or change the seed data (`demo-playwright`, the seed admin and student).
