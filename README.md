# dojo.lms.lite.tests.ai

UI (end-to-end) and API tests for [dojo.lms.lite](https://github.com/qa-senpai/dojo.lms.lite), written with Playwright and TypeScript.

## Preconditions

- Node.js >= 22.17
- The app repository cloned next to this one:

  ```
  dojo/
  ├── dojo.lms.lite/            # application under test
  └── dojo.lms.lite.tests.ai/   # this repository
  ```

- The app installed and built (Playwright starts it from `.next/standalone`):

  ```bash
  cd ../dojo.lms.lite
  npm install
  npm run build
  ```

## Setup

```bash
npm install
npx playwright install chromium
```

Create a `.env` file in the project root:

```dotenv
STUDENT_EMAIL=
STUDENT_PASSWORD=
ADMIN_EMAIL=
ADMIN_PASSWORD=
# optional, defaults to http://127.0.0.1:3106
BASE_URL=
```

Use the seed credentials (`SEED_*`) from `../dojo.lms.lite/scripts/e2e-server.mjs`.

## Running tests

Playwright starts the app automatically on `http://127.0.0.1:3106` with a fresh seeded database (or reuses one already running there).

The `setup` project signs in as admin and saves the session to `playwright/.auth/admin.json` (git-ignored). Later runs reuse it while it is valid, because the app allows only 20 sign-ins per email in 15 minutes. Delete the file to force a new sign-in.

```bash
npx playwright test                              # run all tests
npx playwright test tests/e2e/auth               # run a folder
npx playwright test --ui                         # interactive UI mode
npx playwright test --headed                     # see the browser
npx playwright show-report                       # open the last HTML report
```

## Project structure

```
app/
├── controllers/   # API controllers (users, courses)
└── ui/            # page objects and components
tests/
├── api/           # API tests: sign-in/out, sign-up, course validation
├── e2e/           # UI tests: auth, courses, console errors; test data in e2e/data
├── fixtures/      # page objects, API controllers, test data with cleanup, console errors
└── setup/         # saves the admin session before the tests
```

## Code checks

```bash
npm run lint         # ESLint, fails on any warning (CI runs this)
npm run lint:fix     # fix formatting and auto-fixable problems
npm run typecheck    # TypeScript without emitting files (CI runs this)
```

## CI

The GitHub Actions workflow (`.github/workflows/playwright.yml`) is started manually: **Actions → Playwright Tests → Run workflow**.

It needs these repository secrets: `STUDENT_EMAIL`, `STUDENT_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

The workflow checks out and builds `qa-senpai/dojo.lms.lite`, runs lint and typecheck, then the tests. The HTML report is uploaded as the `playwright-report` artifact.
