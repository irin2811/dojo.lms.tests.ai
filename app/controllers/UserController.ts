import { BaseController, type ApiResult } from './BaseController';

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

export class UserController extends BaseController {
  async createUser(data: CreateUserData): Promise<UserResponse> {
    const response = await this.request.post('/api/auth/sign-up', {
      headers: this.headers,
      data,
      failOnStatusCode: true,
    });
    return (await response.json()) as UserResponse;
  }

  /** Sign-up without failing on error codes: for registration tests. */
  async trySignUp(data: CreateUserData): Promise<ApiResult> {
    return this.toResult(
      await this.request.post('/api/auth/sign-up', {
        headers: this.headers,
        data,
      }),
    );
  }

  /** Signs in on this context (it keeps the cookie) and returns the `dojo_session` token. */
  async loginAsUser(email: string, password: string): Promise<string> {
    await this.request.post('/api/auth/sign-in', {
      headers: this.headers,
      data: { email, password },
      failOnStatusCode: true,
    });

    const { cookies } = await this.request.storageState();
    const session = cookies.find((cookie) => cookie.name === 'dojo_session');

    if (!session) {
      throw new Error('dojo_session cookie not found after sign-in');
    }

    return session.value;
  }

  /** Sign-in without failing on error codes: for negative tests. */
  async trySignIn(email: string, password: string): Promise<ApiResult> {
    return this.toResult(
      await this.request.post('/api/auth/sign-in', {
        headers: this.headers,
        data: { email, password },
      }),
    );
  }

  /**
   * Session state through GET /api/admin/courses (read-only):
   * 401 = no valid session, 403 = signed in, but not as ADMIN, 200 = ADMIN.
   * Pass a token to check that session instead of this context's cookie.
   */
  async getSessionStatus(token?: string): Promise<number> {
    const response = await this.request.get('/api/admin/courses', {
      headers: token ? { Cookie: `dojo_session=${token}` } : {},
    });
    return response.status();
  }

  async logout(): Promise<void> {
    await this.request.post('/api/auth/sign-out', {
      headers: this.headers,
      data: {},
      failOnStatusCode: true,
    });
  }

  /** Needs a context signed in as ADMIN. */
  async deleteUser(userId: string): Promise<void> {
    await this.request.delete(`/api/users/${userId}`, {
      headers: this.headers,
      failOnStatusCode: true,
    });
  }
}
