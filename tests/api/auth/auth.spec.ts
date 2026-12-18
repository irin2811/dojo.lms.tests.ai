import { expect, test } from '@fixtures';

test.describe('API: sign in', () => {
  test('New student signs in with valid credentials', async ({
    userController,
    newStudent,
  }) => {
    const token = await userController.loginAsUser(
      newStudent.email,
      newStudent.password,
    );

    expect(token).toMatch(/^[a-f0-9]{64}$/);

    expect(await userController.getSessionStatus()).toBe(403); // signed in, not admin
  });

  test('Sign-in with a wrong password is rejected', async ({
    userController,
    newStudent,
  }) => {
    const { status, body } = await userController.trySignIn(
      newStudent.email,
      `${newStudent.password}-wrong`,
    );

    expect(status).toBe(401);
    expect(body).toEqual({ error: 'Неправильний email або пароль' });

    expect(await userController.getSessionStatus()).toBe(401); // no session
  });
});

test.describe('API: sign out', () => {
  test('Signed-in new student signs out and the session stops working', async ({
    userController,
    newStudent,
  }) => {
    const token = await userController.loginAsUser(
      newStudent.email,
      newStudent.password,
    );

    await userController.logout();

    expect(await userController.getSessionStatus()).toBe(401);
    // The old token is deleted on the server, not only removed from the cookie jar.
    expect(await userController.getSessionStatus(token)).toBe(401);
  });
});
