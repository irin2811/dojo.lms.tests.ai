export type TestUser = {
  name: string;
  email: string;
  password: string;
};

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(
      `Environment variable ${name} is not set. Check your .env file or CI secrets.`,
    );
  }

  return value;
}

export const student: TestUser = {
  name: 'Студент',
  email: requireEnv('STUDENT_EMAIL'),
  password: requireEnv('STUDENT_PASSWORD'),
};

export const admin: TestUser = {
  name: 'Адміністратор',
  email: requireEnv('ADMIN_EMAIL'),
  password: requireEnv('ADMIN_PASSWORD'),
};

/**
 * A new student for one test. The app limits sign-ins to 20 per email in 15 minutes,
 * so tests that sign in should use their own user instead of the seed student.
 */
export function createUniqueStudent(): TestUser {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: `Студент ${suffix}`,
    email: `student-${suffix}@dojo.test`,
    password: `Student-${suffix}!`,
  };
}
