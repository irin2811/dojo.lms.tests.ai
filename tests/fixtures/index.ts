import { mergeTests } from '@playwright/test';
import { test as apiTest } from './api';
import { test as consoleTest } from './console';
import { test as pagesTest } from './pages';

export const test = mergeTests(pagesTest, apiTest, consoleTest);
export { expect } from '@playwright/test';
