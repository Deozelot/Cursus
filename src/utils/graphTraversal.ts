import type { Course } from '../types';

/**
 * Returns all transitive prerequisite IDs (ancestors) for a given course.
 */
export function getAncestors(courseId: string, allCourses: Course[]): Set<string> {
  const courseMap = new Map(allCourses.map((c) => [c.id, c]));
  const visited = new Set<string>();

  function dfs(id: string) {
    const course = courseMap.get(id);
    if (!course) return;
    for (const prereq of course.prerequisites) {
      if (!visited.has(prereq)) {
        visited.add(prereq);
        dfs(prereq);
      }
    }
  }

  dfs(courseId);
  return visited;
}

/**
 * Returns all transitive dependent IDs (descendants) for a given course.
 */
export function getDescendants(courseId: string, allCourses: Course[]): Set<string> {
  // Build reverse adjacency: prereq → courses that require it
  const dependents = new Map<string, string[]>();
  for (const course of allCourses) {
    for (const prereq of course.prerequisites) {
      if (!dependents.has(prereq)) dependents.set(prereq, []);
      dependents.get(prereq)!.push(course.id);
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
