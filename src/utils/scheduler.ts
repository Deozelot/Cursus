import type { Course } from '../types';
import { getDescendants } from './graphTraversal';

export interface ScheduledSemester {
  semester: number;   // 1-indexed within the generated plan
  courses: Course[];
  totalCredits: number;
}

export interface PlanResult {
  semesters: ScheduledSemester[];
  unscheduled: Course[]; // non-empty only when a dependency cycle was detected
}

/**
 * Generates an optimal course schedule using a greedy critical-path algorithm.
 *
 * Strategy: minimise the number of semesters by filling each one as full as
 * possible (up to `maxCreditsPerSemester`) and always prioritising courses that
 * appear earlier on the longest prerequisite chains (highest transitive-dependent
 * count).  This is equivalent to list-scheduling on a DAG and is optimal in the
 * vast majority of real curricula.
 *
 * @param allCourses   Full course catalogue (used to resolve prereqs)
 * @param takenIds     Courses the student has already completed
 * @param currentIds   Courses the student is taking in the current semester
 * @param maxCredits   Credit cap per planned semester (default 20)
 */
export function generatePlan(
  allCourses: Course[],
  takenIds: Set<string>,
  currentIds: Set<string>,
  maxCredits = 20,
): PlanResult {
  const courseMap = new Map(allCourses.map((c) => [c.id, c]));

  // Both taken and current-semester courses are excluded from scheduling
  const allExcluded = new Set([...takenIds, ...currentIds]);

  // Courses still left to schedule
  const remaining = new Set(
    allCourses.filter((c) => !allExcluded.has(c.id)).map((c) => c.id),
  );

  // "Completed" grows as we schedule semesters; starts with all excluded courses
  const completed = new Set(allExcluded);

  // Precompute criticality = number of transitive descendants.
  // Courses on the critical path score highest and are taken ASAP.
  const crit = new Map<string, number>();
  for (const c of allCourses) {
    crit.set(c.id, getDescendants(c.id, allCourses).size);
  }

  const plan: ScheduledSemester[] = [];

  while (remaining.size > 0) {
    // A course is "available" when every listed prerequisite is either:
    //   • already completed (taken or scheduled in a prior round), OR
    //   • not present in our course list (treated as an external satisfied req)
    const available = [...remaining]
      .map((id) => courseMap.get(id)!)
      .filter((c) =>
        c.prerequisites.every(
          (pid) => completed.has(pid) || !courseMap.has(pid),
        ),
      );

    if (available.length === 0) break; // circular / unresolvable — stop gracefully

    // Sort: highest criticality first; break ties by most credits (helps fill semesters)
    available.sort((a, b) => {
      const critDiff = (crit.get(b.id) ?? 0) - (crit.get(a.id) ?? 0);
      return critDiff !== 0 ? critDiff : b.credits - a.credits;
    });

    // Greedy knapsack: iterate sorted list and add every course that still fits
    const picked: Course[] = [];
    let used = 0;
    for (const c of available) {
      if (used + c.credits <= maxCredits) {
        picked.push(c);
        used += c.credits;
      }
    }

    // Edge case: every available course exceeds the cap individually — force the smallest
    if (picked.length === 0) {
      const smallest = [...available].sort((a, b) => a.credits - b.credits)[0];
      picked.push(smallest);
      used = smallest.credits;
    }

    for (const c of picked) {
      completed.add(c.id);
      remaining.delete(c.id);
    }

    plan.push({
      semester: plan.length + 1,
      courses: picked,
      totalCredits: used,
    });
  }

  return {
    semesters: plan,
    unscheduled: [...remaining].map((id) => courseMap.get(id)!).filter(Boolean),
  };
}

/** Flatten a ScheduledSemester[] into a Map<courseId, plannedSemesterNumber>. */
export function buildPlannedSemesterMap(plan: ScheduledSemester[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of plan) {
    for (const c of s.courses) {
      map.set(c.id, s.semester);
    }
  }
  return map;
}
