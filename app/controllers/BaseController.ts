import type { APIRequestContext, APIResponse } from '@playwright/test';

/** What try* methods return: the test asserts the status and body itself. */
export interface ApiResult {
  status: number;
  body: unknown;
}

/** Shared by every controller: the request context, the Origin header and the try* result. */
export abstract class BaseController {
  constructor(
    protected readonly request: APIRequestContext,
    protected readonly baseURL: string,
  ) {}

  /** Every POST, PATCH and DELETE needs Origin, otherwise the app answers 403. */
  protected get headers(): { Origin: string } {
    return { Origin: this.baseURL };
  }

  protected async toResult(response: APIResponse): Promise<ApiResult> {
    return { status: response.status(), body: await response.json() };
  }
}
