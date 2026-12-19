import type { Course, CourseData } from '@controllers';
import { adminStorageState, createUniqueCourse } from '@data';
import { expect, test } from '@fixtures';

// Data-driven course tests: every table row becomes its own test.

const statusCases = [
  {
    status: 'a draft',
    published: false,
    badge: 'Чернетка',
    cardsInCatalog: 0, // drafts are hidden from the catalog
  },
  {
    status: 'a published course',
    published: true,
    badge: 'Опубліковано',
    cardsInCatalog: 1,
  },
];

const editCases = [
  { field: 'title', input: 'titleInput' },
  { field: 'description', input: 'descriptionInput' },
  { field: 'category', input: 'categoryInput' },
] as const;

type SearchCase = {
  by: string;
  overrides?: Partial<CourseData>;
  query: (course: Course) => string;
};

const searchCases: SearchCase[] = [
  { by: 'its full title', query: (course: Course) => course.title },
  {
    by: 'the unique part of its title',
    overrides: { description: 'Опис курсу для автотесту' },
    query: (course: Course) => course.title.replace('Курс ', ''),
  },
  { by: 'its description', query: (course: Course) => course.description },
];

const emptySearchCases = [
  {
    search: 'text that matches no course',
    published: true,
    query: () => `немає-такого-курсу-${Date.now()}`,
  },
  {
    search: 'the title of a draft course',
    published: false,
    query: (course: Course) => course.title,
  },
];

test.describe('Courses DDT: admin', () => {
  test.use({ storageState: adminStorageState });

  statusCases.forEach(({ status, published, badge, cardsInCatalog }) => {
    test(`Admin creates ${status} through the form`, async ({
      adminCoursesPage,
      adminCoursePage,
      catalogPage,
      courseCleanup,
    }) => {
      const data = createUniqueCourse({ published });

      await test.step('Fill in and submit the "Новий курс" form', async () => {
        await adminCoursesPage.open();
        await adminCoursesPage.newCourseForm.fill(data);
        const { status: code, body } =
          await adminCoursesPage.newCourseForm.submit();
        expect(code, JSON.stringify(body)).toBe(201);
        courseCleanup((body as { id: string }).id);
      });

      await test.step('Check the settings page of the new course', async () => {
        await expect(adminCoursePage.locators.heading).toHaveText(data.title);
        await expect(
          adminCoursePage.settingsForm.locators.publishedCheckbox,
        ).toBeChecked({ checked: published });
      });

      await test.step(`Check the list shows "${badge}"`, async () => {
        await adminCoursesPage.open();
        await expect(
          adminCoursesPage.courseRow(data.title).locators.statusBadge,
        ).toHaveText(badge);
      });

      await test.step(`Check the catalog shows ${cardsInCatalog} card(s)`, async () => {
        await catalogPage.open();
        await catalogPage.search(data.title);
        await expect(catalogPage.locators.courseCards).toHaveCount(
          cardsInCatalog,
        );
      });
    });
  });

  editCases.forEach(({ field, input }) => {
    test(`Admin edits the ${field} of a course`, async ({
      adminCoursePage,
      createCourse,
    }) => {
      const course = await createCourse({ published: false });
      const newValue = createUniqueCourse()[field];

      await test.step(`Change the ${field} and save`, async () => {
        await adminCoursePage.openById(course.id);
        await adminCoursePage.settingsForm.fill({ [field]: newValue });
        const { status } = await adminCoursePage.settingsForm.submit();
        expect(status).toBe(200);
        await expect(
          adminCoursePage.settingsForm.locators.successStatus,
        ).toHaveText('Збережено');
      });

      await test.step(`Check the new ${field} is kept after a reload`, async () => {
        await adminCoursePage.reload();
        await expect(adminCoursePage.settingsForm.locators[input]).toHaveValue(
          newValue,
        );
      });
    });
  });
});

test.describe('Courses DDT: catalog search', () => {
  searchCases.forEach(({ by, overrides, query }) => {
    test(`Search finds a published course by ${by}`, async ({
      catalogPage,
      createCourse,
    }) => {
      const course = await createCourse({ published: true, ...overrides });

      await test.step('Search the catalog', async () => {
        await catalogPage.open();
        await catalogPage.search(query(course));
      });

      await test.step('Check only this course is found', async () => {
        await expect(catalogPage.locators.courseCards).toHaveCount(1);
        await expect(
          catalogPage.courseByTitle(course.title).root,
        ).toBeVisible();
      });
    });
  });
});

test.describe('Courses DDT: catalog empty state', () => {
  emptySearchCases.forEach(({ search, published, query }) => {
    test(`Searching for ${search} shows the empty state`, async ({
      catalogPage,
      createCourse,
    }) => {
      const course = await createCourse({ published });

      await test.step('Search the catalog', async () => {
        await catalogPage.open();
        await catalogPage.search(query(course));
      });

      await test.step('Check the empty state and no cards', async () => {
        await expect(catalogPage.locators.emptyMessage).toHaveText(
          'Курсів не знайдено. Спробуйте інший запит.',
        );
        await expect(catalogPage.locators.courseCards).toHaveCount(0);
      });
    });
  });
});
