import { BaseController, type ApiResult } from './BaseController';

// Endpoints: ../dojo.lms.lite/docs/documentation/lms.md. Needs a context signed in as ADMIN.

// Data required to create a course
export interface CourseData {
  title: string;
  description: string;
  category: string;
  published: boolean;
}

// Course data with an ID
export interface Course extends CourseData {
  id: string;
}

export class CourseController extends BaseController {
  /** POST /api/courses -> 201 { id } */
  async createCourse(data: CourseData): Promise<string> {
    const response = await this.request.post('/api/courses', {
      headers: this.headers,
      data,
      failOnStatusCode: true,
    });
    const { id } = (await response.json()) as { id: string };
    return id;
  }

  /** POST /api/courses without failing on error codes: for validation and access tests. */
  async tryCreateCourse(data: unknown): Promise<ApiResult> {
    return this.toResult(
      await this.request.post('/api/courses', { headers: this.headers, data }),
    );
  }

  /** GET /api/admin/courses/:id without failing on error codes (404 after deletion). */
  async tryGetCourse(courseId: string): Promise<ApiResult> {
    return this.toResult(
      await this.request.get(`/api/admin/courses/${courseId}`),
    );
  }

  /** DELETE /api/courses/:id without failing on error codes: cleanup also runs after a test deleted the course. */
  async tryDeleteCourse(courseId: string): Promise<ApiResult> {
    return this.toResult(
      await this.request.delete(`/api/courses/${courseId}`, {
        headers: this.headers,
      }),
    );
  }
}
