# Component catalog — Dojo LMS Lite

Reusable blocks of the app and their roots, taken from the app source (`../dojo.lms.lite/src`). They are **not yet
verified live**: check a root with `playwright-cli` before relying on it, and add the date when you do. Exact texts
are in the `lms-business-context` skill.

| Block | Kind | Where | Root | Notes |
| --- | --- | --- | --- | --- |
| `Header` | singleton | every page | `getByRole('navigation', { name: 'Головна навігація' })` | guest: "Увійти", "Зареєструватися"; signed in: "Моє навчання", (admin) "Керування курсами", `.username`, button "Вийти" |
| `Footer` | singleton | every page | `getByRole('contentinfo')` | static text "Навчайся. Практикуйся. Перевіряй." |
| `CourseCard` | repeatable | `/courses` | `main article.card` | badge = category, h2 link = title, "Розділів: N", "Відкрити →" |
| `DashboardCourseCard` | repeatable | `/dashboard` | `main article.card` | badge "Завершено" / "У процесі", h2 = title (no link), "Завершено розділів: X / Y", `progress` "Прогрес: <title>", "N%", "Продовжити →" |
| `ChapterNav` | singleton | `/learn/:courseId/:chapterId` | `aside.chapter-nav` | h2 "Розділи", links "1. <title>", current link has `aria-current="page"`, optional h3 "Файли курсу" with links "<file> ↓" |
| `LessonTabs` | singleton | player | `getByRole('tablist', { name: 'Матеріали розділу' })` | tabs "Конспект", "Відео", "ДЗ", "Вправи" (only those that exist); panel = `getByRole('tabpanel')` |
| `ExerciseCard` | repeatable | player, tab "Вправи" | `article.panel` filtered by `h3` title | quiz: group "Оберіть відповідь" + radios, "Перевірити відповідь"; code: textbox "JavaScript", "Запустити тести"; result `role="status"`, error `role="alert"`, "✓ Виконано" |
| `HomeworkItem` | repeatable | `/admin/courses/:id`, section "Домашні роботи" | one item with text "<name> · <chapter> · <status>" | select "Рішення" ("На доопрацювання" / "Зараховано"), "Коментар", "Зберегти перевірку" |
| `StudentRow` | repeatable | `/admin/courses/:id`, section "Учасники (N)" | one row with the student's email | button "Відкликати доступ" (native `confirm`) |
| `FormFeedback` | per form | every `RemoteForm` | the form | error `getByRole('alert')`, success `getByRole('status')` "Збережено"; busy button text "Зачекайте…" |

## Not components

- **Native confirm dialogs** (delete course / chapter / exercise / file, revoke access): handled in page methods with
  `page.once('dialog', ...)`, see `ExampleModal.md`.
- **Single-use forms** ("Новий курс", "Налаштування курсу", "Матеріали розділу", "Нова вправа", sign-in, sign-up):
  their fields stay in the page's Locators class.
