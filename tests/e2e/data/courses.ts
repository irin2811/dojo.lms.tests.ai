import type { CourseData } from '@controllers';

/**
 * A course with a unique title, description and category. The catalog is shared by
 * parallel tests and earlier runs, so tests look for their own course, not for counts.
 */
export function createUniqueCourse(
  overrides: Partial<CourseData> = {},
): CourseData {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    title: `Курс ${suffix}`,
    description: `Опис курсу для автотесту ${suffix}`,
    category: `Категорія ${suffix}`,
    published: true,
    ...overrides,
  };
}
