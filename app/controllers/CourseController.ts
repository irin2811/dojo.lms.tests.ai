import type { APIRequestContext } from '@playwright/test';
import type { ApiResult } from './UserController';

// Endpoints: ../dojo.lms.lite/docs/documentation/lms.md. Needs a context signed in as ADMIN.

export interface CourseData {
  title: string;
  description: string;
  category: string;
  published: boolean;
}

export interface Course extends CourseData {
  id: string;
}

export class CourseController {
  request: APIRequestContext;
  baseURL: string;

  constructor(request: APIRequestContext, baseURL: string) {
    this.request = request;
    this.baseURL = baseURL;
  }

  /** POST /api/courses -> 201 { id } */
  async createCourse(data: CourseData): Promise<string> {
    const response = await this.request.post('/api/courses', {
      headers: { Origin: this.baseURL },
      data,
      failOnStatusCode: true,
    });
    const { id } = (await response.json()) as { id: string };
    return id;
  }

  /** GET /api/admin/courses/:id without failing on error codes (404 after deletion). */
  async tryGetCourse(courseId: string): Promise<ApiResult> {
    const response = await this.request.get(`/api/admin/courses/${courseId}`);
    return { status: response.status(), body: await response.json() };
  }

  /** DELETE /api/courses/:id without failing on error codes: cleanup also runs after a test deleted the course. */
  async tryDeleteCourse(courseId: string): Promise<ApiResult> {
    const response = await this.request.delete(`/api/courses/${courseId}`, {
      headers: { Origin: this.baseURL },
    });
    return { status: response.status(), body: await response.json() };
  }
}
