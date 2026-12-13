import type { APIRequestContext } from '@playwright/test';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'STUDENT';
}

export interface UserResponse {
  user: User;
}

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
}

export interface ApiResult {
  status: number;
  body: unknown;
}

export class UserController {
  request: APIRequestContext;
  baseURL: string;

  constructor(request: APIRequestContext, baseURL: string) {
    this.request = request;
    this.baseURL = baseURL;
  }

  async createUser(data: CreateUserData): Promise<UserResponse> {
    const response = await this.request.post('/api/auth/sign-up', {
      headers: { Origin: this.baseURL },
      data,
      failOnStatusCode: true,
    });
    return (await response.json()) as UserResponse;
  }

  /** Sign-up without failing on error codes: for registration tests. */
  async trySignUp(data: CreateUserData): Promise<ApiResult> {
    const response = await this.request.post('/api/auth/sign-up', {
      headers: { Origin: this.baseURL },
      data,
    });
    return { status: response.status(), body: await response.json() };
  }

  /** Signs in on this context (it keeps the cookie) and returns the `dojo_session` token. */
  async loginAsUser(email: string, password: string): Promise<string> {
    const response = await this.request.post('/api/auth/sign-in', {
      headers: { Origin: this.baseURL },
      data: { email, password },
      failOnStatusCode: true,
    });

    const sessionCookie = response
      .headersArray()
      .find(
        (header) =>
          header.name.toLowerCase() === 'set-cookie' &&
          header.value.startsWith('dojo_session='),
      );

    if (!sessionCookie) {
      throw new Error('dojo_session cookie not found in sign-in response');
    }

    // "dojo_session=<token>; Path=/; HttpOnly; ..." -> "<token>"
    const [nameValue = ''] = sessionCookie.value.split(';');
    return nameValue.slice('dojo_session='.length);
  }

  /** Sign-in without failing on error codes: for negative tests. */
  async trySignIn(email: string, password: string): Promise<ApiResult> {
    const response = await this.request.post('/api/auth/sign-in', {
      headers: { Origin: this.baseURL },
      data: { email, password },
    });
    return { status: response.status(), body: await response.json() };
  }

  async logout(): Promise<void> {
    await this.request.post('/api/auth/sign-out', {
      headers: { Origin: this.baseURL },
      data: {},
      failOnStatusCode: true,
    });
  }

  /** Needs a context signed in as ADMIN. */
  async deleteUser(userId: string): Promise<void> {
    await this.request.delete(`/api/users/${userId}`, {
      headers: { Origin: this.baseURL },
      failOnStatusCode: true,
    });
  }
}
