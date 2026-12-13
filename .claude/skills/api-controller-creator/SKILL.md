---
name: api-controller-creator
description: Create or extend an API Controller for the Dojo LMS Lite Playwright project in this repo. Use when the user asks for a new controller class, new API methods (sign-up / sign-in / sign-out, courses, chapters, exercises, enrollment and students, attempts, progress, homework and reviews, attachments, user deletion), or wants to replace slow UI setup or cleanup with HTTP calls under app/api/.
---

# API Controller creator

Create API controllers for the Dojo LMS Lite JSON API. Read the reference example (`references/ExampleController.md`
in this skill's folder), the existing files in `app/api/` (if any), and the API part of the `lms-business-context`
skill before writing a new controller, and match their style. The authoritative API description is
`docs/documentation/lms.md` in the app repo (https://github.com/qa-senpai/dojo.lms.lite, local clone
`../dojo.lms.lite`); exercise payloads are in `docs/documentation/exercises.md`.

## What a controller is here

The app has a **JSON API** under `/api`, handled by one catch-all route
(`../dojo.lms.lite/src/app/api/[...path]/route.ts`, the best source when the docs are not enough):

- The session is the httpOnly cookie **`dojo_session`**, set by `POST /api/auth/sign-in` or `/sign-up` on the
  `APIRequestContext`. The role and user id come **only** from it; a body can't change them. There are no tokens.
- Every mutation (anything but GET) needs `Content-Type: application/json` (Playwright sets it for `data: {...}`;
  otherwise **415**) and `Origin: <APP_URL>` (otherwise **403** "Неприпустиме джерело запиту"). Playwright does not
  send `Origin`, so the **fixture** that creates the context sets `extraHTTPHeaders: { Origin: baseURL }`; the
  controller does not add it per request.
- Status codes: create → **201** with `{ id }` (course, chapter, exercise, attachment); other mutations → **200**
  `{ ok: true }` or the saved entity; sign-up → **201** `{ user: { id, name, email, role } }`, sign-in → **200**
  `{ user }`. Errors are JSON `{ "error": "<Ukrainian message>" }`: 400 invalid input, 401 no session, 403 wrong role or
  Origin, 404 invisible or missing (drafts, foreign ids), 409 duplicate email / accepted homework resubmit / admin
  deleting themselves, 413 body > 128 KiB, 415 wrong content type, 429 auth throttle.
- **PATCH saves the full form**: omitted optional fields are reset to defaults (for example `published` becomes
  `false`). Update methods take the full entity.

Controllers wrap an `APIRequestContext`, send these requests, check the status, and return typed data.

## File layout

Put every controller in a single file named after the class, directly in `app/api/`:

```text
app/api/
  index.ts
  AuthController.ts          # sign-up, sign-in, sign-out
  CourseController.ts        # courses, enrollment, students
  ChapterController.ts       # chapters, reorder, progress, homework
  ExerciseController.ts      # exercises, reorder, attempts
  ReviewController.ts        # homework review
  AttachmentController.ts    # upload / download / delete files
  UserController.ts          # delete a user (admin)
  CourseController.types.ts  # optional controller-specific interfaces and types
```

- `<Name>Controller.ts` holds the endpoints and the request methods. Split by API resource as above; create a
  controller only when a test or fixture needs it.
- Keep controller-specific interfaces and types (request payloads, parsed responses) in
  `<Name>Controller.types.ts` next to it when needed; do not create empty type files.
- `app/api/index.ts` re-exports every controller and its public types.
- There is no locators split: a controller has no selectors, so a folder per controller adds nothing.
  If a controller grows big helpers of its own, move it to `app/api/<Name>Controller/` with an `index.ts` barrel,
  mirroring the page-object layout.

## Barrel imports and TypeScript paths

- Consumers import from the barrel: `import { CourseController } from '@api'`. Export types with `export type`.
- Inside `app/api/`, import sibling files directly (`./CourseController`, `./CourseController.types`), never through
  `@api`, to avoid circular imports through the barrel.
- Add the `@api` alias to `tsconfig.json` (`"@api": ["./app/api/index.ts"]`) together with the first controller.
  Today `paths` is empty. Preserve existing options and paths.

## Controller class

```ts
import { type APIRequestContext, expect } from '@playwright/test';

// Endpoints from docs/documentation/lms.md. Needs a context signed in as ADMIN, with the Origin header.
export class CourseController {
  constructor(private readonly request: APIRequestContext) {}
}
```

- Take the `APIRequestContext` in the constructor as `private readonly request`. Never create or dispose contexts
  inside a controller: the fixture owns the context's lifetime, its session and its `Origin` header.
- Use path-only URLs (`/api/courses`); the base URL comes from `playwright.config.ts` or the `baseURL` passed to
  `playwright.request.newContext`.
- Ids are strings: `demo-playwright` for the seed course, UUIDs for everything else. Build URLs from them with
  template strings; use `params` for query strings (`/api/courses` with `params: { q }`).
- Leave a short comment at the top saying which role the context must have and where the endpoints are documented.
- Import only what is used.

## Methods

- Name methods for the business action: `signUp`, `signIn`, `createCourse`, `updateCourse`, `deleteCourse`,
  `enroll`, `addStudent`, `revokeStudent`, `createChapter`, `markAsRead`, `submitHomework`, `review`,
  `createExercise`, `attemptQuiz`, `deleteUser`.
- Send JSON with `data: {...}`. Upload files with `multipart: { file: { name, mimeType, buffer } }`.
- Check success inside the method with the exact code and the response text in the message, so a failure shows the
  server's error: `expect(response.status(), await response.text()).toBe(201)`. Never rely on `response.ok()` alone.
- Action methods return `Promise<void>`; create methods return the new id (`Promise<string>`); read methods return a
  typed value parsed from `await response.json()`. Do not return the raw `APIResponse` to tests.
- **Negative API tests** need the response itself (status + `error` message). Give them a separate method that
  returns `{ status, body }` without asserting (`trySignUp`, `tryCreateCourse`), or call `request` in the test's
  page-free API spec through a fixture; do not weaken the asserting methods.
- No `waitForTimeout`, no retries in loops; one request per action.

## Data

- Users come from `tests/e2e/data/users.ts` via `@data` (`adminUser`, `seedStudent` from `.env`,
  `createUniqueStudent()`). Pass them into controller methods from fixtures or tests. Do not hardcode credentials,
  emails or ids in controllers.
- Course, chapter and exercise payloads follow the field lists in `lms-business-context` and
  `docs/documentation/exercises.md` (QUIZ: `options` 2–8 strings, `answer` index from 0; CODE: `starter`,
  `tests: [{ input: unknown[], expected: unknown }]`, where `input` is the **argument list** of `solve`).

## Using controllers: fixtures, not `new` in tests

- Tests never do `new XController(request)`. Controllers are used from fixtures (see the `playwright-fixtures`
  skill).
- Admin setup and teardown (create course / chapter / exercise, delete it, delete a fresh user) run in a standalone
  context signed in as admin (`adminRequest` and its controllers in `tests/fixtures/api.ts`), so they never change who the browser is.
- A call that must act as the **browser's** user (a student's attempt or homework through the API) uses
  `context.request`, which shares the `dojo_session` cookie with the page. That context has no `Origin` header, so pass
  `headers: { Origin: baseURL }` in that fixture's controller or create it with the header.
- Expose a controller that tests call directly as a fixture named after the class with a lowercase first letter
  (`CourseController` → `courseController`) in `tests/fixtures/api.ts`, and keep `tests/fixtures/index.ts`
  merging it.

## Reference example

`references/ExampleController.md` contains controllers, an optional types file, the barrel and the fixture that
uses them. Copy its structure into `app/api/<Name>Controller.ts` and expose it through `app/api/index.ts`. If a
controller for the same resource exists, extend it instead of creating a second one.

## Workflow

1. Find the endpoint, payload and status codes in `lms-business-context` and `docs/documentation/lms.md`. When unsure,
   read the route source or watch the browser's request with `playwright-cli` (`requests` / `request <n>`, see the
   `playwright-cli` skill). Note the success and the failure codes.
2. Create `app/api/<Name>Controller.ts` (and `<Name>Controller.types.ts` if needed). Update `app/api/index.ts`.
3. Wire it into a fixture when a test or another fixture uses it, following the `playwright-fixtures` skill.
4. Run `npx tsc --noEmit` and `npx eslint app/api tests/fixtures`. If a test uses the controller, run
   `PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium <spec>` and report the result faithfully. If no
   test uses it yet, say that the controller is unchecked against the running app.
5. Updating the barrel and wiring fixtures are part of creating a controller. Do not edit tests, unrelated
   configuration, or other controllers unless the user asked for it.
