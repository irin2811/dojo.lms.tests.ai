---
name: lms-business-context
description: Business context of Dojo LMS Lite, the app under test (roles, courses, chapters, quiz/code exercises, homework review, enrollment, progress, attachments, HTTP API, validation rules, seed data and exact Ukrainian UI texts). Use when planning, generating, reviewing or healing any UI or API test for dojo.lms.lite, when choosing test data, or when you need to know what behaviour is expected and which status code or message the app returns.
---

# Dojo LMS Lite: business context

Dojo LMS Lite is a small, free learning platform. An **admin** builds courses (chapters with notes,
video, homework and exercises). A **student** signs up, enrolls in a course, reads chapters, solves
quiz and JavaScript exercises, submits homework, and sees their progress. The admin reviews homework.

- App source: https://github.com/qa-senpai/dojo.lms.lite, local clone `../dojo.lms.lite` (Next.js + SQLite).
  Behaviour and API spec: `docs/documentation/lms.md`, exercise authoring: `docs/documentation/exercises.md`,
  test ideas: `docs/testing/capstone.md`. The GitHub `main` is the source of truth; keep the local clone up to date
  (user deletion arrived in commit `e36ab35`).
- UI language is **Ukrainian**. Use the exact texts below in locators (`getByRole(..., { name })`, `getByLabel`).
- Base URL for tests: `http://127.0.0.1:3106`. `playwright.config.ts` starts it via
  `node scripts/e2e-server.mjs`, which uses a **fresh temporary SQLite** seeded on every start, and deletes it on exit.
  If a server is already running, it is reused, and it may contain extra data from earlier runs (for example, other courses).
- Credentials come from `.env`: `ADMIN_EMAIL` / `ADMIN_PASSWORD`, `STUDENT_EMAIL` / `STUDENT_PASSWORD`.
  Never hardcode passwords in tests.

## Roles and access

| Who | Can |
|---|---|
| Guest | See the public catalog `/courses` and published course pages `/courses/:id` (description + chapter titles only). Sign up / sign in. |
| STUDENT | Everything a guest can, plus: enroll themselves, read **published** chapters of enrolled courses, attempt exercises, submit homework, download course files, see `/dashboard`. |
| ADMIN | Everything, plus: course/chapter/exercise CRUD, publish/unpublish, reorder, preview draft chapters, add/revoke students by email, upload/delete files, review homework, delete user accounts (not their own) via the API. Nav link "Керування курсами". |

- The role and user id are taken **only from the session cookie** `dojo_session` (7 days). The body cannot change them.
- Unauthenticated → **401** "Увійдіть до облікового запису". Student on an admin action → **403** "Потрібні права адміністратора".
- Student opening a chapter of a course they are not enrolled in → **403** "Спочатку запишіться на курс".
- Draft course/chapter, or someone else's / non-existent id → **404** (drafts are invisible, not forbidden).
- `/dashboard`, `/learn/*` require sign-in. `/admin/*` requires ADMIN. Signed-in users visiting `/sign-in` or `/sign-up` are redirected to `/dashboard`.

## Core business rules

**Catalog and enrollment**
- All published courses are free. A student enrolls with "Записатися на курс" on the course page.
- An admin can add an **already registered** student by email (unknown email → 404 "Користувача з таким email не знайдено").
- An admin can revoke access. This is **not a ban**: the student can enroll again, and old progress is kept.
- Catalog search `?q=` matches title or description. The `?category=` filter is a select built from existing categories.

**Drafts / publishing**
- Course and chapter have `published`. Drafts are hidden from students (catalog, course page, player, API).
- An admin can preview a draft chapter ("Переглянути розділ").
- The public course page never contains private lesson text; chapter content and files need enrollment or admin.

**Progress / completion**
- A chapter is complete when it is **read** ("Позначити як прочитане") **and** all its exercises are passed
  **and**, if it has homework, the homework is **ACCEPTED**.
- Course % = completed published chapters / all published chapters, rounded. **Empty course = 0%, not 100%.**
- Adding a new published chapter or exercise changes the denominator, so the % can go down.
- Editing an exercise **resets** results for that exercise.
- A failed attempt after a success does **not** cancel the success.
- Only reading the notes does not complete a chapter that has unfinished exercises or homework.
- Dashboard card: badge "У процесі" / "Завершено" (100%), "Завершено розділів: X / Y", `progressbar "Прогрес: <title>"`, "N%".

**Exercises**
- QUIZ: 2–8 options, exactly one correct answer (`answer` = index from 0). Grading happens on the server.
  The correct answer is **never** sent to the student (player JSON / RSC). Results: "✓ Правильно!" /
  "Відповідь неправильна. Спробуйте ще раз." The "Перевірити відповідь" button is disabled until an option is chosen.
- CODE: the student writes `function solve(...input)`. It runs in the **browser** (Worker inside a sandboxed iframe,
  no network), not on the server. The result is compared to `expected` as JSON (object key order ignored).
  Up to 30 tests, code up to 20 000 chars, timeout 5 s (infinite loop → timeout fail). Button "Запустити тести".
  The client sends `{code, passed}`, so `passed` can be faked. This is a known, accepted limitation (learning progress, not secure exams).
  No Secure Context APIs are used, so execution works on plain HTTP.

**Exercise authoring** (`docs/documentation/exercises.md`; admin chapter page → "Вправи" → details "Нова вправа")
- Both types: "Назва вправи" 2–180 chars, "Умова" 1–10 000 chars. "Тип": "Тест" (QUIZ) or "JavaScript" (CODE).
- QUIZ: "Варіанти тесту (JSON масив рядків)" = 2–8 non-empty strings, each ≤1000 chars; "Правильна відповідь тесту
  (нумерація від 0)" = index, so `1` is the second option. API: `{title, kind:"QUIZ", prompt, options, answer}`.
- CODE: "Стартовий JavaScript — функція solve" is plain code (`function solve(numbers) { /* Ваш код */ }`);
  "Тести JavaScript (JSON)" = array of `{input, expected}`. API: `{title, kind:"CODE", prompt, starter, tests}`.
- `input` is the **argument list**: `[[2, 3, 4]]` calls `solve([2, 3, 4])`, `[2, 3]` calls `solve(2, 3)`, `[[]]` passes an
  empty array, `[]` calls `solve()` with no arguments. 1–30 tests, ≤10 arguments each, JSON values only.
- Comparison: value type and array order matter, object key order does not. The whole suite has 5 s.
- Check an exercise: "Додати вправу" → "Переглянути розділ" → tab "Вправи"; try a right and a wrong answer
  (for the sum example: `return numbers.reduce((sum, n) => sum + n, 0)` passes, `return 0` fails some tests).
- Saving a changed exercise resets students' results for it.

**Homework (ДЗ)**
- Status flow: `PENDING` ("Очікує перевірки") → `REVISION` ("Потрібне доопрацювання"; feedback **required**)
  → student resubmits → `PENDING` → `ACCEPTED` ("Зараховано").
- A student cannot resubmit an ACCEPTED homework (**409**). The admin can still send it back to REVISION.
- Submitting for a chapter without homework → 400 "Для цього розділу немає ДЗ".
- Content: 3–10 000 chars ("Додайте відповідь або посилання"). REVISION without feedback → "Поясніть, що потрібно доопрацювати".
- No emails, GitHub or LLM side effects.

**Video and Markdown**
- A direct `.mp4/.webm/.ogg` URL gets a native player. Any other URL is shown as a link that opens in a new tab.
  Only http/https URLs without user:password ("Потрібне HTTP або HTTPS посилання").
- Markdown never renders raw HTML (XSS-safe).

**Files (Матеріали курсу)**
- Admin upload "Файл до 5 MB" → "Додати файл". 1 byte – 5 MiB. Types: PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP.
- Stored in SQLite. Download is `octet-stream` attachment + `nosniff`, with an access check (enrolled or admin).
- Students see them in the player sidebar under "Файли курсу" as "<name> ↓".

**Deletion** cascades: deleting a course removes chapters, files and all results. Deleting a chapter or exercise removes its results.
Deleting a user (`DELETE /api/users/:userId`, admin, no body, API only) removes the account with all its sessions,
enrollments, progress, exercise attempts and homework. Codes: 200 `{"ok":true}`; 401 no session; 403 not an admin, or
`Origin` missing / wrong; 404 unknown id (also after a successful delete); 409 "Ви не можете видалити власний
обліковий запис" when the admin deletes themselves.
The UI shows a `confirm()` dialog first (handle it with `page.once('dialog', d => d.accept())`).

## Validation rules (server, zod)

| Field | Rule | Message |
|---|---|---|
| email | valid email, trimmed, lower-cased, ≤254 | "Вкажіть коректний email" |
| password | 8–128 chars | "Пароль — щонайменше 8 символів" |
| name (sign-up) | 2–80 chars | "Вкажіть ім’я" |
| course/chapter/exercise title | 2–180 chars | "Назва — щонайменше 2 символи" |
| course description | ≤10 000; category ≤80 | |
| chapter notes | ≤60 000; homework ≤10 000 | |
| quiz | 2–8 options, answer < options.length | "Додайте 2–8 варіантів і правильний номер відповіді" |
| code | ≥1 test, ≤30 tests, input array ≤10 args | "Додайте хоча б один тест для solve(...args)" |
| reorder ids | must be **all** existing ids, no duplicates | 400 |

Sign-up/sign-in errors: duplicate email → **409** "Цей email уже зареєстровано"; wrong credentials → **401**
"Неправильний email або пароль"; more than 20 attempts per email → **429** "Забагато спроб. Повторіть через 15 хвилин".
Note: the HTML inputs also have `required`/`minLength`, so the browser may block invalid UI submits before any request is sent.
To test server messages, use the API, or check the native validation state in the UI.

## HTTP API (all under `/api`, handled by one catch-all route)

Mutations require `Content-Type: application/json` (otherwise **415** "Потрібен application/json") **and**
`Origin: http://127.0.0.1:3106` (otherwise **403** "Неприпустиме джерело запиту"). Playwright `request` does not send
Origin by default, so set it in `extraHTTPHeaders`. Body >128 KiB → 413, malformed JSON / invalid input → 400.
Errors are JSON `{ "error": "<message>" }`. Responses are `private, no-store`.

| Method | URL | Notes |
|---|---|---|
| POST | `/api/auth/sign-up` | `{name,email,password}` → **201** `{user:{id,name,email,role}}`, signs the user in automatically |
| POST | `/api/auth/sign-in` | `{email,password}` → sets `dojo_session` |
| POST | `/api/auth/sign-out` | revokes the session |
| DELETE | `/api/users/:userId` | admin; deletes the account and all its data (see **Deletion**) |
| GET | `/api/health` | `{status:"ok"}` |
| GET | `/api/courses?q=` | public published courses |
| GET | `/api/courses/:courseId` | description + published chapter titles |
| POST / PATCH / DELETE | `/api/courses[/:courseId]` | admin; `{title,description,category,published}` |
| GET | `/api/admin/courses[/:courseId]` | admin reads (incl. drafts) |
| POST | `/api/courses/:courseId/enroll` | self-enroll |
| POST / DELETE | `/api/courses/:courseId/students` | admin grant / revoke `{email}` |
| POST / PATCH / DELETE | `/api/courses/:courseId/chapters[/:chapterId]` | admin; `{title,notes,video_url,homework,published}` |
| GET | `/api/courses/:courseId/chapters/:chapterId` | player data, **no quiz answer** |
| GET | `/api/admin/courses/:courseId/chapters/:chapterId` | admin chapter + exercise answers |
| POST | `/api/courses/:courseId/chapters/reorder` | `{ids:[...]}` |
| POST / PATCH / DELETE | `.../chapters/:chapterId/exercises[/:exerciseId]` | admin; `{title,kind,prompt,options,answer,starter,tests}` |
| POST | `.../chapters/:chapterId/exercises/reorder` | `{ids:[...]}` |
| POST | `.../exercises/:exerciseId/attempt` | QUIZ `{answer:0}`, CODE `{code,passed}` |
| POST | `.../chapters/:chapterId/progress` | `{done:true}` / `{done:false}` |
| POST | `.../chapters/:chapterId/homework` | `{content}` |
| PATCH | `/api/courses/:courseId/reviews/:submissionId` | `{status:"ACCEPTED"\|"REVISION", feedback}` |
| POST | `/api/courses/:courseId/attachments` | admin multipart, field `file` |
| GET / DELETE | `/api/courses/:courseId/attachments/:fileId` | download / admin delete |

**PATCH saves the full form.** Omitted optional fields are reset to defaults (for example, `published` becomes `false`).
Always send every field you want to keep.

## Seed data (always present after seed)

- Admin "Адміністратор" `admin@dojo.test`, student "Студент" `student@dojo.test` (passwords in `.env`).
- Course id **`demo-playwright`** (stable id), "Перші кроки в автоматизації", category "Автоматизація", published.
  - Chapter 1 "Тестування та перша перевірка": notes, homework "Опишіть три сценарії перевірки форми входу…",
    QUIZ "Що перевіряє assert?" (correct = index 0 "Відповідність результату очікуванню"),
    CODE "Сума двох чисел" (`solve(a,b)` → a+b; tests `[2,3]→5`, `[-4,4]→0`, `[0,0]→0`).
  - Chapter 2 "Підсумок курсу": notes only.
  - Chapter ids are random UUIDs. Read them from the API or the UI, never hardcode them.
- The seed student may already be enrolled, depending on the DB state. Don't rely on this: create your own data.

**Test data rule:** every test creates its own data (unique email/title, for example with a timestamp) and cleans it up:
courses through `DELETE /api/courses/:id` (cascades), fresh users through `DELETE /api/users/:userId` with the id from
the sign-up response.
Prefer the admin API for setup/teardown and the UI for the behaviour under test. Do not mutate the seed course
in ways other tests depend on.

## Pages and key UI texts

Nav ("Головна навігація"): logo → `/courses`, "Курси", guest: "Увійти", "Зареєструватися"; signed in:
"Моє навчання", (admin) "Керування курсами", user name, button "Вийти". Form success shows "Збережено",
errors appear in `role="alert"` with the server message.

| Page | URL | Key elements |
|---|---|---|
| Sign in | `/sign-in` | h1 "Увійти до навчання", labels "Email", "Пароль", button "Увійти", link "Створити обліковий запис" → `/dashboard` |
| Sign up | `/sign-up` | h1 "Створити обліковий запис", labels "Ім’я", "Email", "Пароль", button "Зареєструватися", link "Уже маєте обліковий запис? Увійти" |
| Catalog | `/courses` (`/` redirects here) | h1 "Курси", "Пошук" (placeholder "Назва або опис курсу"), select "Категорія" ("Усі категорії"), button "Знайти", link "Скинути", card link "Відкрити →", "Розділів: N"; empty: "Курсів не знайдено. Спробуйте інший запит." |
| Course | `/courses/:id` | "← Усі курси", h2 "Програма курсу", badge "Безкоштовний доступ"; guest: "Увійти для навчання"; not enrolled: "Записатися на курс"; enrolled: "Перейти до навчання"; no chapters: "Розділи ще готуються." |
| Dashboard | `/dashboard` | h1 "Моє навчання", "Вітаємо, <name>…", course cards, "Продовжити →"; empty: "Ви ще не записані на курси." + "Обрати курс →" |
| Player | `/learn/:courseId/:chapterId` | "← Моє навчання", sidebar h2 "Розділи" ("1. <title>", current has `aria-current=page`), tablist "Матеріали розділу" with tabs "Конспект", "Відео", "ДЗ", "Вправи" (only those that exist), "Позначити як прочитане" / "Скасувати позначку прочитання", ДЗ textbox "Відповідь або посилання" + "Надіслати роботу" / "Надіслати повторно", quiz radio group "Оберіть відповідь", "Перевірити відповідь", code textbox "JavaScript", "Запустити тести", "← Попередній розділ", "Наступний розділ →" / on last chapter "До результатів →" |
| Admin courses | `/admin/courses` (`/admin` redirects) | h1 "Керування курсами", "Усі курси" with badges "Опубліковано" / "Чернетка", "Новий курс" form: "Назва курсу", "Опис курсу (Markdown)", "Категорія", checkbox "Опубліковано", "Створити курс" |
| Admin course | `/admin/courses/:id` | "Налаштування курсу" ("Зберегти курс"), "Розділи" (reorder buttons "↑ <title>" / "↓ <title>", `<details>` "Новий розділ" → "Створити розділ"), "Матеріали курсу", "Домашні роботи" ("<name> · <chapter> · <status>", select "Рішення": "На доопрацювання" / "Зараховано", "Коментар", "Зберегти перевірку"; empty "Робіт на перевірку поки немає."), "Учасники (N)": "Email студента" + "Додати учасника", "Відкликати доступ", "Переглянути курс", "Видалити курс" |
| Admin chapter | `/admin/courses/:id/chapters/:chapterId` | "← До курсу", "Матеріали розділу": "Назва розділу", "Конспект (Markdown)", "Посилання на відео", "Домашнє завдання (Markdown)", "Опубліковано", "Зберегти розділ"; "Вправи (N)", details "<title> · Тест" / "· JavaScript", "Нова вправа": "Назва вправи", "Тип", "Умова", "Варіанти тесту (JSON масив рядків)", "Правильна відповідь тесту (нумерація від 0)", "Стартовий JavaScript — функція solve", "Тести JavaScript (JSON)", "Додати вправу" / "Зберегти вправу", "Видалити вправу"; "Переглянути розділ", "Видалити розділ" |

## High-value scenarios (from the course test plan)

1. Sign-up: valid, duplicate email (409), bad email, short password.
2. Sign-in: success/failure, session kept after reload, logout, `/dashboard` protected.
3. Roles: student has no admin nav and gets 403 on admin mutations.
4. Courses: CRUD, draft vs published visibility, search/category, empty state.
5. Chapters: CRUD, reorder, drafts invisible to students, prev/next navigation.
6. Access: enroll, admin add by email, revoke + re-enroll keeps progress, closed content and files.
7. Quiz: wrong → right, retry, result persisted; answer not leaked in the player response.
8. JavaScript: correct, wrong answer, syntax error, infinite loop (5 s timeout).
9. Homework: submit → revision (feedback required) → resubmit → accept; accepted can't be resubmitted.
10. Completion: reading alone doesn't complete; empty course is 0%; new chapter lowers the %.
11. Files: upload/download, content check, type/size validation, no access without enrollment.
12. API security: no session (401), wrong/missing Origin (403), wrong content type (415), other course's ids (404), malformed JSON (400).
13. UI: mobile viewport, keyboard, labels/roles, empty lists, network errors.
14. User deletion (API): admin deletes a student → 200 and their enrollments/progress are gone; repeat → 404;
    admin deletes themselves → 409; student or guest → 403 / 401; missing Origin → 403.
