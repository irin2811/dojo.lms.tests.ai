import type { Locator, Page } from '@playwright/test';

export abstract class BaseComponent {
  constructor(readonly root: Locator) {}

  protected get page(): Page {
    return this.root.page();
  }
}
