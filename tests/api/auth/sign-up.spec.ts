import { createUniqueStudent } from '@data';
import { expect, test } from '@fixtures';
import type { UserResponse } from '@controllers';

// DDT: every row overrides one field of valid data and expects 400 with the app's message
// (rules: ../dojo.lms.lite/src/modules/accounts/rules.ts).
const invalidSignUpCases: {
  title: string;
  field: 'name' | 'email' | 'password';
  value: string;
  error: string;
}[] = [
  {
    title: 'an email without @',
    field: 'email',
    value: 'student-at-dojo.test',
    error: 'Вкажіть коректний email',
  },
  {
    title: 'an email without a domain',
    field: 'email',
    value: 'student@',
    error: 'Вкажіть коректний email',
  },
  {
    title: 'an empty email',
    field: 'email',
    value: '',
    error: 'Вкажіть коректний email',
  },
  {
    title: 'a password of 7 characters',
    field: 'password',
    value: 'Abc-123',
    error: 'Пароль — щонайменше 8 символів',
  },
  {
    title: 'an empty password',
    field: 'password',
    value: '',
    error: 'Пароль — щонайменше 8 символів',
  },
  {
    title: 'a name of 1 character',
    field: 'name',
    value: 'А',
    error: 'Вкажіть ім’я',
  },
  {
    title: 'a name of spaces only',
    field: 'name',
    value: '   ',
    error: 'Вкажіть ім’я',
  },
];

test.describe('API: sign up', () => {
  test('New user registers with valid data and is signed in', async ({
    userController,
    userCleanup,
  }) => {
    const data = createUniqueStudent();

    const { status, body } = await userController.trySignUp(data);

    expect(status, JSON.stringify(body)).toBe(201);
    const { user } = body as UserResponse;
    userCleanup(user.id); // right after creation, before checks that can fail
    expect(user).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      name: data.name,
      email: data.email,
      role: 'STUDENT',
    });

    expect(await userController.getSessionStatus()).toBe(403); // signed in right after sign-up
  });

  test('Registration with an already registered email is rejected', async ({
    userController,
    newStudent,
  }) => {
    const data = { ...createUniqueStudent(), email: newStudent.email };

    const { status, body } = await userController.trySignUp(data);

    expect(status).toBe(409);
    expect(body).toEqual({ error: 'Цей email уже зареєстровано' });

    expect(await userController.getSessionStatus()).toBe(401); // no session created
  });

  for (const { title, field, value, error } of invalidSignUpCases) {
    test(`Registration with ${title} is rejected`, async ({
      userController,
    }) => {
      const data = { ...createUniqueStudent(), [field]: value };

      const { status, body } = await userController.trySignUp(data);

      expect(status).toBe(400);
      expect(body).toEqual({ error });

      expect(await userController.getSessionStatus()).toBe(401); // no session created
    });
  }
});
