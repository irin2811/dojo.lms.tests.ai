import { expect, test } from '@fixtures';

// Guest browser. Courses are created and deleted through the admin API.
// The catalog is shared by parallel tests, so every check looks for this test's own course.

test.describe('Catalog: draft and published courses', () => {
  test('Published course is listed in the catalog and opens', async ({
    page,
    catalogPage,
    coursePage,
    createCourse,
  }) => {
    const course = await createCourse({ published: true });
    await catalogPage.open();

    await catalogPage.search(course.title);

    const card = catalogPage.courseByTitle(course.title);
    await expect(card.root).toBeVisible();
    await expect(card.locators.category).toHaveText(course.category);
    await expect(card.locators.description).toHaveText(course.description);
    await expect(card.locators.chaptersCount).toHaveText('Розділів: 0');

    await card.open();

    await expect(page).toHaveURL(`/courses/${course.id}`);
    await expect(coursePage.locators.heading).toHaveText(course.title);
  });

  test('Draft course is hidden from the catalog and its page is not found', async ({
    catalogPage,
    coursePage,
    createCourse,
  }) => {
    const draft = await createCourse({ published: false });
    await catalogPage.open();

    await expect(
      catalogPage.locators.categorySelect.getByRole('option', {
        name: draft.category,
      }),
    ).toHaveCount(0);

    await catalogPage.search(draft.title);

    await expect(catalogPage.courseByTitle(draft.title).root).toHaveCount(0);
    await expect(catalogPage.locators.emptyMessage).toBeVisible();

    await coursePage.openById(draft.id);
    await expect(coursePage.locators.notFoundHeading).toBeVisible();
  });
});

test.describe('Catalog: search and category', () => {
  test('Search finds a course by part of its title', async ({
    page,
    catalogPage,
    createCourse,
  }) => {
    const course = await createCourse();
    const titlePart = course.title.replace('Курс ', ''); // the unique suffix only
    await catalogPage.open();

    await catalogPage.search(titlePart);

    await expect(page).toHaveURL(/[?&]q=/);
    await expect(catalogPage.locators.searchInput).toHaveValue(titlePart);
    await expect(catalogPage.locators.courseCards).toHaveCount(1);
    await expect(catalogPage.courseByTitle(course.title).root).toBeVisible();
  });

  test('Search finds a course by a word from its description', async ({
    catalogPage,
    createCourse,
  }) => {
    const word = `слово${Date.now()}`;
    const course = await createCourse({
      description: `Курс про тестування, ключ: ${word}`,
    });
    await catalogPage.open();

    await catalogPage.search(word);

    await expect(catalogPage.locators.courseCards).toHaveCount(1);
    await expect(catalogPage.courseByTitle(course.title).root).toBeVisible();
  });

  test('Category filter shows only courses of that category', async ({
    page,
    catalogPage,
    createCourse,
  }) => {
    const wanted = await createCourse();
    const other = await createCourse();
    await catalogPage.open();

    await catalogPage.filterByCategory(wanted.category);

    await expect(page).toHaveURL(/[?&]category=/);
    await expect(catalogPage.locators.categorySelect).toHaveValue(
      wanted.category,
    );
    await expect(catalogPage.locators.courseCards).toHaveCount(1);
    const card = catalogPage.courseByTitle(wanted.title);
    await expect(card.root).toBeVisible();
    await expect(card.locators.category).toHaveText(wanted.category);
    await expect(catalogPage.courseByTitle(other.title).root).toHaveCount(0);
  });

  test('Reset clears the search and shows all courses again', async ({
    page,
    catalogPage,
    createCourse,
  }) => {
    const course = await createCourse();
    const other = await createCourse();
    await catalogPage.open();
    await catalogPage.locators.searchInput.fill(course.title);
    await catalogPage.filterByCategory(course.category);
    await expect(catalogPage.courseByTitle(other.title).root).toHaveCount(0);

    await catalogPage.resetFilters();

    await expect(page).toHaveURL(catalogPage.url);
    await expect(catalogPage.locators.searchInput).toHaveValue('');
    await expect(catalogPage.courseByTitle(course.title).root).toBeVisible();
    await expect(catalogPage.courseByTitle(other.title).root).toBeVisible();
  });

  test('Reset also resets the category select', async ({
    catalogPage,
    createCourse,
  }) => {
    test.fail(
      true,
      'App bug: after "Скинути" the URL and the list are reset, but the select keeps the old ' +
        'category until a page reload (uncontrolled <select defaultValue> on client navigation).',
    );
    const course = await createCourse();
    await catalogPage.open();
    await catalogPage.filterByCategory(course.category);

    await catalogPage.resetFilters();

    await expect(catalogPage.locators.categorySelect).toHaveValue('', {
      timeout: 2_000,
    });
  });
});

test.describe('Catalog: empty states', () => {
  test('Search with no matches shows the empty state', async ({
    catalogPage,
  }) => {
    await catalogPage.open();

    await catalogPage.search(`немає-такого-курсу-${Date.now()}`);

    await expect(catalogPage.locators.emptyMessage).toBeVisible();
    await expect(catalogPage.locators.courseCards).toHaveCount(0);
  });

  test('Course without chapters says its chapters are being prepared', async ({
    coursePage,
    createCourse,
  }) => {
    const course = await createCourse();

    await coursePage.openById(course.id);

    await expect(coursePage.locators.heading).toHaveText(course.title);
    await expect(coursePage.locators.noChaptersMessage).toBeVisible();
  });
});
