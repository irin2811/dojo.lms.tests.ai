import { createUniqueCourse } from '@data';
import { expect, test } from '@fixtures';

// DDT: each row breaks one field of valid course data. POST /api/courses must answer 400 with the message.
// Rules: ../dojo.lms.lite/src/modules/course-authoring/rules.ts. The app has no own text for max length
// and types, so those rows expect the default (English) zod messages.
const invalidCourseCases = [
  {
    title: 'an empty title',
    data: { title: '' },
    error: 'Назва — щонайменше 2 символи',
  },
  {
    title: 'a title of 1 character',
    data: { title: 'А' },
    error: 'Назва — щонайменше 2 символи',
  },
  {
    title: 'a title of spaces only',
    data: { title: '   ' },
    error: 'Назва — щонайменше 2 символи',
  },
  {
    title: 'a title of 181 characters',
    data: { title: 'А'.repeat(181) },
    error: 'Too big: expected string to have <=180 characters',
  },
  {
    title: 'a category of 81 characters',
    data: { category: 'К'.repeat(81) },
    error: 'Too big: expected string to have <=80 characters',
  },
  {
    title: 'a description of 10001 characters',
    data: { description: 'О'.repeat(10001) },
    error: 'Too big: expected string to have <=10000 characters',
  },
  {
    title: '"published" that is not a boolean',
    data: { published: 'yes' },
    error: 'Invalid input: expected boolean, received string',
  },
];

test.describe('API: course validation', () => {
  invalidCourseCases.forEach(({ title, data, error }) => {
    test(`Creating a course with ${title} is rejected`, async ({
      courseController,
    }) => {
      const payload = { ...createUniqueCourse(), ...data };

      const { status, body } =
        await test.step('Send POST /api/courses as admin', () =>
          courseController.tryCreateCourse(payload));

      await test.step('Check the response is 400 with the validation message', () => {
        expect(status).toBe(400);
        expect(body).toEqual({ error });
      });
    });
  });
});

test.describe('API: course access', () => {
  test('Guest cannot create a course', async ({ guestCourseController }) => {
    const { status, body } =
      await test.step('Send POST /api/courses without a session', () =>
        guestCourseController.tryCreateCourse(createUniqueCourse()));

    await test.step('Check the response is 401', () => {
      expect(status).toBe(401);
      expect(body).toEqual({ error: 'Увійдіть до облікового запису' });
    });
  });
});
