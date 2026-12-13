import { mergeTests } from '@playwright/test';
import { test as apiTest } from './api';
import { test as pagesTest } from './pages';

export const test = mergeTests(pagesTest, apiTest);
export { expect } from '@playwright/test';
