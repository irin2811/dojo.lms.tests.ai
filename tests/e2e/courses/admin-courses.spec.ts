import { adminStorageState, createUniqueCourse } from '@data';
import { expect, test } from '@fixtures';

// The browser is signed in as admin with the session saved by tests/setup/auth.setup.ts.
test.use({ storageState: adminStorageState });

test.describe('Admin: courses CRUD', () => {
  test('Admin creates a course through the form', async ({
    adminCoursesPage,
    adminCoursePage,
    courseCleanup,
  }) => {
    const data = createUniqueCourse({ published: false });
    await adminCoursesPage.open();
    await expect(adminCoursesPage.locators.heading).toBeVisible();

    await adminCoursesPage.newCourseForm.fill(data);
    const { status, body } = await adminCoursesPage.newCourseForm.submit();
    expect(status, JSON.stringify(body)).toBe(201);

    const { id } = body as { id: string };
    courseCleanup(id); // right after creation, before checks that can fail
    await adminCoursePage.waitForOpened(id);
    await expect(adminCoursePage.locators.heading).toHaveText(data.title);

    const form = adminCoursePage.settingsForm.locators;
    await expect(form.titleInput).toHaveValue(data.title);
    await expect(form.descriptionInput).toHaveValue(data.description);
    await expect(form.categoryInput).toHaveValue(data.category);
    await expect(form.publishedCheckbox).not.toBeChecked();

    await adminCoursePage.backToList();
    await expect(adminCoursesPage.locators.heading).toBeVisible();
    const createdCourseRow = adminCoursesPage.courseRow(data.title);
    await expect(createdCourseRow.root).toBeVisible();
    await expect(createdCourseRow.locators.statusBadge).toHaveText('Чернетка');
  });

  test('Admin sees an existing course in the list and opens its settings', async ({
    adminCoursesPage,
    adminCoursePage,
    createCourse,
  }) => {
    const course = await createCourse({ published: true });
    await adminCoursesPage.open();

    const existingCourseRow = adminCoursesPage.courseRow(course.title);
    await expect(existingCourseRow.root).toBeVisible();
    await expect(existingCourseRow.locators.statusBadge).toHaveText('Опубліковано');

    await existingCourseRow.open();
    await adminCoursePage.waitForOpened(course.id);
    await expect(adminCoursePage.locators.heading).toHaveText(course.title);

    const courseForm = adminCoursePage.settingsForm.locators;
    await expect(courseForm.titleInput).toHaveValue(course.title);
    await expect(courseForm.descriptionInput).toHaveValue(course.description);
    await expect(courseForm.categoryInput).toHaveValue(course.category);
    await expect(courseForm.publishedCheckbox).toBeChecked();
  });

  test('Admin edits the title, description and category of a course', async ({
    adminCoursesPage,
    adminCoursePage,
    createCourse,
  }) => {
    const course = await createCourse({ published: false });
    const changes = createUniqueCourse({ published: false });
    await adminCoursePage.openById(course.id);

    await adminCoursePage.settingsForm.fill(changes);
    const { status, body } = await adminCoursePage.settingsForm.submit();
    expect(status, JSON.stringify(body)).toBe(200);

    const courseForm = adminCoursePage.settingsForm.locators;
    await expect(courseForm.successStatus).toHaveText('Збережено');
    await expect(adminCoursePage.locators.heading).toHaveText(changes.title);

    await adminCoursePage.reload();
    await expect(courseForm.titleInput).toHaveValue(changes.title);
    await expect(courseForm.descriptionInput).toHaveValue(changes.description);
    await expect(courseForm.categoryInput).toHaveValue(changes.category);

    await adminCoursesPage.open();
    await expect(adminCoursesPage.courseRow(changes.title).root).toBeVisible();
    await expect(adminCoursesPage.courseRow(course.title).root).toHaveCount(0);
  });

  test('Admin deletes a course after confirming', async ({
    adminCoursesPage,
    adminCoursePage,
    createCourse,
    courseController,
  }) => {
    const course = await createCourse();
    await adminCoursePage.openById(course.id);

    const { status, confirmText } = await adminCoursePage.deleteCourse();

    expect(confirmText).toBe('Видалити курс і всі його дані?');
    expect(status).toBe(200);
    await adminCoursesPage.waitForOpened();
    await expect(adminCoursesPage.courseRow(course.title).root).toHaveCount(0);
    const { status: readStatus } = await courseController.tryGetCourse(
      course.id,
    );
    expect(readStatus).toBe(404);
  });
});

test.describe('Admin: draft and publication', () => {
  test('Admin publishes a draft and it becomes available to view', async ({
    adminCoursesPage,
    adminCoursePage,
    coursePage,
    createCourse,
  }) => {
    const course = await createCourse({ published: false });
    await adminCoursePage.openById(course.id);
    await expect(adminCoursePage.locators.viewCourseLink).toBeHidden();

    await adminCoursePage.settingsForm.fill({ published: true });
    const { status } = await adminCoursePage.settingsForm.submit();

    expect(status).toBe(200);
    await expect(
      adminCoursePage.settingsForm.locators.successStatus,
    ).toHaveText('Збережено');
    await expect(adminCoursePage.locators.viewCourseLink).toBeVisible();

    await adminCoursesPage.open();
    await expect(
      adminCoursesPage.courseRow(course.title).locators.statusBadge,
    ).toHaveText('Опубліковано');

    await coursePage.openById(course.id);
    await expect(coursePage.locators.heading).toHaveText(course.title);
  });

  test('Admin unpublishes a course and its public page is no longer found', async ({
    adminCoursesPage,
    adminCoursePage,
    coursePage,
    createCourse,
  }) => {
    const course = await createCourse({ published: true });
    await adminCoursePage.openById(course.id);
    await expect(adminCoursePage.locators.viewCourseLink).toBeVisible();

    await adminCoursePage.settingsForm.fill({ published: false });
    const { status } = await adminCoursePage.settingsForm.submit();

    expect(status).toBe(200);
    await expect(
      adminCoursePage.settingsForm.locators.successStatus,
    ).toHaveText('Збережено');
    await expect(adminCoursePage.locators.viewCourseLink).toBeHidden();

    await adminCoursesPage.open();
    await expect(
      adminCoursesPage.courseRow(course.title).locators.statusBadge,
    ).toHaveText('Чернетка');

    await coursePage.openById(course.id);
    await expect(coursePage.locators.notFoundHeading).toBeVisible();
  });
});
