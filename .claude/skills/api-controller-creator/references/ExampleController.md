# Example

Templates based on `docs/documentation/lms.md` and `src/app/api/[...path]/route.ts` of Dojo LMS Lite. They are not
verified against the running app yet: run them once and fix any status code that differs.

## Action controller — `app/api/AuthController.ts`

```typescript
import { type APIRequestContext, expect } from '@playwright/test';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'STUDENT';
}

// /api/auth/*. Sign-in and sign-up set the httpOnly `dojo_session` cookie on this context.
// The context must send `Origin: <baseURL>` (set by the fixture), or every POST gets 403.
export class AuthController {
  constructor(private readonly request: APIRequestContext) {}

  /** Creates the account and signs it in (201). Duplicate email → 409 "Цей email уже зареєстровано". */
  async signUp(name: string, email: string, password: string): Promise<SessionUser> {
    const response = await this.request.post('/api/auth/sign-up', { data: { name, email, password } });
    expect(response.status(), `sign-up failed for ${email}: ${await response.text()}`).toBe(201);
    return ((await response.json()) as { user: SessionUser }).user;
  }

  /** Wrong credentials → 401 "Неправильний email або пароль"; > 20 attempts per email → 429. */
  async signIn(email: string, password: string): Promise<SessionUser> {
    const response = await this.request.post('/api/auth/sign-in', { data: { email, password } });
    expect(response.status(), `sign-in failed for ${email}: ${await response.text()}`).toBe(200);
    return ((await response.json()) as { user: SessionUser }).user;
  }

  async signOut(): Promise<void> {
    const response = await this.request.post('/api/auth/sign-out', { data: {} });
    expect(response.status(), await response.text()).toBe(200);
  }

  /** For negative tests: no assertion, returns the status and the `{ error }` body. */
  async trySignUp(data: unknown): Promise<{ status: number; body: { error?: string } }> {
    const response = await this.request.post('/api/auth/sign-up', { data });
    return { status: response.status(), body: await response.json() };
  }
}
```

## Controller with a types file — `app/api/CourseController.ts`

`app/api/CourseController.types.ts`:

```typescript
/** PATCH saves the full form: always send every field. */
export interface CourseInput {
  title: string; // 2–180
  description: string; // ≤ 10 000, Markdown
  category: string; // ≤ 80
  published: boolean;
}

export interface ChapterInput {
  title: string;
  notes: string; // Markdown, ≤ 60 000
  video_url: string; // http(s); direct .mp4/.webm/.ogg → native player
  homework: string; // empty = no homework
  published: boolean;
}
```

`app/api/CourseController.ts`:

```typescript
import { type APIRequestContext, expect } from '@playwright/test';
import type { ChapterInput, CourseInput } from './CourseController.types';

// Admin course API (docs/documentation/lms.md). The context must be signed in as ADMIN and send Origin.
// Create → 201 { id }; update / delete / students → 200. Deleting a course cascades to chapters, exercises,
// enrollments, progress, homework and files.
export class CourseController {
  constructor(private readonly request: APIRequestContext) {}

  async createCourse(course: CourseInput): Promise<string> {
    const response = await this.request.post('/api/courses', { data: course });
    expect(response.status(), `create course "${course.title}": ${await response.text()}`).toBe(201);
    return ((await response.json()) as { id: string }).id;
  }

  async updateCourse(courseId: string, course: CourseInput): Promise<void> {
    const response = await this.request.patch(`/api/courses/${courseId}`, { data: course });
    expect(response.status(), `update course ${courseId}: ${await response.text()}`).toBe(200);
  }

  async deleteCourse(courseId: string): Promise<void> {
    const response = await this.request.delete(`/api/courses/${courseId}`);
    expect(response.status(), `delete course ${courseId}: ${await response.text()}`).toBe(200);
  }

  async createChapter(courseId: string, chapter: ChapterInput): Promise<string> {
    const response = await this.request.post(`/api/courses/${courseId}/chapters`, { data: chapter });
    expect(response.status(), `create chapter "${chapter.title}": ${await response.text()}`).toBe(201);
    return ((await response.json()) as { id: string }).id;
  }

  /** Grants access to an already registered student. Unknown email → 404. */
  async addStudent(courseId: string, email: string): Promise<void> {
    const response = await this.request.post(`/api/courses/${courseId}/students`, { data: { email } });
    expect(response.status(), `add ${email} to ${courseId}: ${await response.text()}`).toBe(200);
  }

  /** Not a ban: the student can enroll again, old progress is kept. */
  async revokeStudent(courseId: string, email: string): Promise<void> {
    const response = await this.request.delete(`/api/courses/${courseId}/students`, { data: { email } });
    expect(response.status(), `revoke ${email} from ${courseId}: ${await response.text()}`).toBe(200);
  }
}
```

## Exercise payloads — `app/api/ExerciseController.ts` (fragment)

Shapes from `docs/documentation/exercises.md`.

```typescript
export type ExerciseInput =
  | { title: string; kind: 'QUIZ'; prompt: string; options: string[]; answer: number }
  | { title: string; kind: 'CODE'; prompt: string; starter: string; tests: { input: unknown[]; expected: unknown }[] };

// QUIZ: 2–8 non-empty options (≤ 1000 chars), `answer` is the index from 0.
const quiz: ExerciseInput = {
  title: 'Довжина масиву',
  kind: 'QUIZ',
  prompt: 'Яке значення має [4, 0, 8].length?',
  options: ['2', '3', '8'],
  answer: 1,
};

// CODE: `input` is the argument list of solve(...input): [[2, 3, 4]] calls solve([2, 3, 4]).
// 1–30 tests, ≤ 10 args each; the whole suite has 5 s.
const code: ExerciseInput = {
  title: 'Сума елементів масиву',
  kind: 'CODE',
  prompt: 'Поверніть суму чисел у масиві numbers. Для порожнього масиву поверніть 0.',
  starter: 'function solve(numbers) { /* Ваш код */ }',
  tests: [
    { input: [[2, 3, 4]], expected: 9 },
    { input: [[]], expected: 0 },
  ],
};
```

Editing an exercise resets students' results for it, so tests that check results create their own exercise.

## User deletion — `app/api/UserController.ts`

`DELETE /api/users/:userId` (added in app commit `e36ab35`; the local `../dojo.lms.lite` must include it). Admin
only, no body. Deletes the account with its sessions, enrollments, progress, attempts and homework.

```typescript
import { type APIRequestContext, expect } from '@playwright/test';

// The context must be signed in as ADMIN and send Origin.
// 200 { ok: true }; 404 unknown id (also after a successful delete); 409 the admin deleting themselves.
export class UserController {
  constructor(private readonly request: APIRequestContext) {}

  async deleteUser(userId: string): Promise<void> {
    const response = await this.request.delete(`/api/users/${userId}`);
    expect(response.status(), `delete user ${userId}: ${await response.text()}`).toBe(200);
  }
}
```

The user id comes from the sign-up response (`AuthController.signUp(...).id`).

## Barrel

`app/api/index.ts`:

```typescript
export { AuthController } from './AuthController';
export type { SessionUser } from './AuthController';
export { CourseController } from './CourseController';
export type { ChapterInput, CourseInput } from './CourseController.types';
export { UserController } from './UserController';
```

Consumers use `import { CourseController } from '@api'`.

## Fixture that exposes it

`tests/fixtures/api.ts`: a standalone admin session, so setup and teardown don't change who the browser is.

```typescript
import { test as base, type APIRequestContext } from '@playwright/test';
import { AuthController, CourseController, UserController } from '@api';
import { adminUser } from '@data';

type ApiFixtures = {
  courseController: CourseController;
  userController: UserController;
};

type AdminContext = { adminRequest: APIRequestContext };

export const test = base.extend<ApiFixtures & AdminContext>({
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

Then keep it in `mergeTests(...)` in `tests/fixtures/index.ts` (or extend it from `data.ts`, see the
`playwright-fixtures` skill).
