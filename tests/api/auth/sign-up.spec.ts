import { createUniqueStudent } from '@data';
import { expect, test } from '@fixtures';
import type { UserResponse } from '@controllers';

// GET /api/admin/courses is read-only and tells the session state apart:
// 401 = no valid session, 403 = signed in, but not as ADMIN.
const SESSION_PROBE = '/api/admin/courses';

test.describe('API: sign up', () => {
  test('New user registers with valid data and is signed in', async ({
    request,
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

    const probe = await request.get(SESSION_PROBE);
    expect(probe.status()).toBe(403);
  });

  test('Registration with an already registered email is rejected', async ({
    request,
    userController,
    newStudent,
  }) => {
    const data = { ...createUniqueStudent(), email: newStudent.email };

    const { status, body } = await userController.trySignUp(data);

    expect(status).toBe(409);
    expect(body).toEqual({ error: 'Цей email уже зареєстровано' });

    const probe = await request.get(SESSION_PROBE);
    expect(probe.status()).toBe(401);
  });

  test('Registration with an invalid email is rejected', async ({
    request,
    userController,
  }) => {
    const data = { ...createUniqueStudent(), email: 'student-at-dojo.test' };

    const { status, body } = await userController.trySignUp(data);

    expect(status).toBe(400);
    expect(body).toEqual({ error: 'Вкажіть коректний email' });

    const probe = await request.get(SESSION_PROBE);
    expect(probe.status()).toBe(401);
  });

  test('Registration with a password shorter than 8 characters is rejected', async ({
    request,
    userController,
  }) => {
    const data = { ...createUniqueStudent(), password: 'Abc-123' }; // 7 characters

    const { status, body } = await userController.trySignUp(data);

    expect(status).toBe(400);
    expect(body).toEqual({ error: 'Пароль — щонайменше 8 символів' });

    const probe = await request.get(SESSION_PROBE);
    expect(probe.status()).toBe(401);
  });
});
