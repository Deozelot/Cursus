import type { Course } from '../types';
import { requirementsOf } from './curriculumUtils';

/**
 * Returns all transitive requirement IDs (ancestors) for a given course.
 * Corequisites count as requirements.
 */
export function getAncestors(courseId: string, allCourses: Course[]): Set<string> {
  const courseMap = new Map(allCourses.map((c) => [c.id, c]));
  const visited = new Set<string>();

  function dfs(id: string) {
    const course = courseMap.get(id);
    if (!course) return;
    for (const req of requirementsOf(course)) {
      if (!visited.has(req)) {
        visited.add(req);
        dfs(req);
      }
    }
  }

  dfs(courseId);
  return visited;
}

/**
 * Returns all transitive dependent IDs (descendants) for a given course.
 * Corequisites count as requirements.
 */
export function getDescendants(courseId: string, allCourses: Course[]): Set<string> {
  // Build reverse adjacency: requirement → courses that require it
  const dependents = new Map<string, string[]>();
  for (const course of allCourses) {
    for (const req of requirementsOf(course)) {
      if (!dependents.has(req)) dependents.set(req, []);
      dependents.get(req)!.push(course.id);
    }
  }

  const visited = new Set<string>();

  function dfs(id: string) {
    for (const dep of dependents.get(id) ?? []) {
      if (!visited.has(dep)) {
        visited.add(dep);
        dfs(dep);
      }
    }
  }

  dfs(courseId);
  return visited;
}
