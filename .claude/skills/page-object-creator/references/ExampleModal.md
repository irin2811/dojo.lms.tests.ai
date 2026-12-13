# Example — dialogs

## The app has no modal dialogs today

Dojo LMS Lite does not render any `<dialog>` or overlay. Every destructive admin action asks through the native
browser `window.confirm`:

| Action (button) | Page | Confirm text |
| --- | --- | --- |
| "Видалити курс" | `/admin/courses/:id` | "Видалити курс і всі його дані?" |
| "Відкликати доступ" | `/admin/courses/:id` | "Відкликати доступ для <email>?" |
| "Видалити розділ" | `/admin/courses/:id/chapters/:chapterId` | "Видалити розділ і його результати?" |
| "Видалити вправу" | `/admin/courses/:id/chapters/:chapterId` | "Видалити вправу та її результати?" |
| delete a course file | `/admin/courses/:id` | "Видалити <file name>?" |

A native dialog is not part of the DOM, so it gets **no** class and no locators. The page method that clicks the
button handles it. Register the handler **before** the click; Playwright dismisses unhandled dialogs, and then
nothing is deleted.

```typescript
// app/ui/pages/AdminCoursePage/AdminCoursePage.ts (fragment)
async deleteCourse(): Promise<void> {
  this.page.once('dialog', async (dialog) => {
    await dialog.accept();
  });
  await this.locators.deleteCourseButton.click();
  await this.page.waitForURL(/\/admin\/courses$/);
}

/** Cancel in the confirm: nothing is deleted. */
async cancelDeleteCourse(): Promise<void> {
  this.page.once('dialog', async (dialog) => {
    await dialog.dismiss();
  });
  await this.locators.deleteCourseButton.click();
}

/** Accepts the confirm and returns its text; the test asserts it. */
async revokeAccess(email: string): Promise<string> {
  const dialogPromise = this.page.waitForEvent('dialog');
  const click = this.studentRow(email).getByRole('button', { name: 'Відкликати доступ' }).click();
  const dialog = await dialogPromise;
  const message = dialog.message();
  await dialog.accept();
  await click;
  return message;
}
```

```typescript
// in the test
const confirmText = await adminCoursePage.revokeAccess(student.email);
expect(confirmText).toBe(`Відкликати доступ для ${student.email}?`);
```

Check the exact URL after `deleteCourse` live; the redirect target above is an assumption.

## If the app gets a real dialog

Only then create `app/ui/modals/` with a `BaseModal` and one folder per modal, in the same shape as a component,
and add the `@modals` alias. Dependency rule: `pages ──► modals ──► components`; a modal never imports a page.

```typescript
// app/ui/modals/BaseModal.ts
import type { Locator } from '@playwright/test';
import { BaseComponent } from '../components';

export abstract class BaseModal extends BaseComponent {
  protected readonly closeButton: Locator;

  constructor(root: Locator) {
    super(root);
    this.closeButton = root.getByRole('button', { name: 'Закрити' });
  }

  async close(): Promise<void> {
    await this.closeButton.click();
    await this.root.waitFor({ state: 'hidden' });
  }
}
```

Tests check the state themselves: `await expect(someModal.root).toBeVisible()`.

A singleton modal picks its root by role: `super(page.getByRole('dialog', { name: '<title>' }))`. The page that
opens it exposes it as a `readonly` field, and its opening action may return it for fluent use.
