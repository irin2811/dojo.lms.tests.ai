import { test as base } from '@playwright/test';

type ConsoleFixtures = {
  consoleErrors: string[];
};

export const test = base.extend<ConsoleFixtures>({
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];

    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await use(errors);
  },
});
