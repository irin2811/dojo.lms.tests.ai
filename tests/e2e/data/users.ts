export type TestUser = {
  name: string;
  email: string;
  password: string;
};

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Environment variable ${name} is not set. Check your .env file or CI secrets.`);
  }

  return value;
};

export const student: TestUser = {
  name: 'Студент',
  email: requireEnv('STUDENT_EMAIL'),
  password: requireEnv('STUDENT_PASSWORD'),
};
