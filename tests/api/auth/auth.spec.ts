import { expect, test } from '@fixtures';

const SESSION_PROBE = '/api/admin/courses';

test.describe('API: sign in', () => {
  test('New student signs in with valid credentials', async ({
    request,
    userController,
    newStudent,
  }) => {
    const token = await userController.loginAsUser(
      newStudent.email,
      newStudent.password,
    );

    expect(token).toMatch(/^[a-f0-9]{64}$/);

    const probe = await request.get(SESSION_PROBE);
    expect(probe.status()).toBe(403);
    expect(await probe.json()).toEqual({
      error: 'Потрібні права адміністратора',
    });
  });

  test('Sign-in with a wrong password is rejected', async ({
    request,
    userController,
    newStudent,
  }) => {
    const { status, body } = await userController.trySignIn(
      newStudent.email,
      `${newStudent.password}-wrong`,
    );

    expect(status).toBe(401);
    expect(body).toEqual({ error: 'Неправильний email або пароль' });

    const probe = await request.get(SESSION_PROBE);
    expect(probe.status()).toBe(401);
  });
});

test.describe('API: sign out', () => {
  test('Signed-in new student signs out and the session stops working', async ({
    request,
    userController,
    newStudent,
  }) => {
    const token = await userController.loginAsUser(
      newStudent.email,
      newStudent.password,
    );

    await userController.logout();

    const probe = await request.get(SESSION_PROBE);
    expect(probe.status()).toBe(401);
    expect(await probe.json()).toEqual({
      error: 'Увійдіть до облікового запису',
    });

    // The old token is deleted on the server, not only removed from the cookie jar.
    const oldSessionProbe = await request.get(SESSION_PROBE, {
      headers: { Cookie: `dojo_session=${token}` },
    });
    expect(oldSessionProbe.status()).toBe(401);
  });
});
