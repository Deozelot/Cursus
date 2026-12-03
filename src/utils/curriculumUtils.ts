import type { AreaType, Course } from '../types';
import { AREA_ORDER } from '../types';

/** Areas that have at least one course, in canonical order. */
export function areasInUse(courses: Course[]): AreaType[] {
  const used = new Set(courses.map((c) => c.area));
  return AREA_ORDER.filter((a) => used.has(a));
}

/** Highest semester number in the catalogue (number of columns in the default view). */
export function semesterCount(courses: Course[]): number {
  return courses.reduce((max, c) => Math.max(max, c.semester), 0);
}

/**
 * Sum of credits, counting each choiceGroup once (with its largest member),
 * since the student takes only one course from each group.
 */
export function countedCredits(courses: Course[]): number {
  const groupMax = new Map<string, number>();
  let total = 0;
  for (const c of courses) {
    if (c.choiceGroup) {
      groupMax.set(c.choiceGroup, Math.max(groupMax.get(c.choiceGroup) ?? 0, c.credits));
    } else {
      total += c.credits;
    }
  }
  for (const v of groupMax.values()) total += v;
  return total;
}

/** Number of courses, counting each choiceGroup once. */
export function countedCourses(courses: Course[]): number {
  const groups = new Set<string>();
  let n = 0;
  for (const c of courses) {
    if (c.choiceGroup) groups.add(c.choiceGroup);
    else n++;
  }
  return n + groups.size;
}

/** Credits per catalogue semester (choice groups counted once). */
export function creditsBySemester(courses: Course[]): Map<number, number> {
  const bySem = new Map<number, Course[]>();
  for (const c of courses) {
    if (!bySem.has(c.semester)) bySem.set(c.semester, []);
    bySem.get(c.semester)!.push(c);
  }
  return new Map([...bySem].map(([sem, list]) => [sem, countedCredits(list)]));
}

/** All requirement ids of a course: prerequisites + corequisites. */
export function requirementsOf(course: Course): string[] {
  return course.corequisites?.length
    ? [...course.prerequisites, ...course.corequisites]
    : course.prerequisites;
}

/**
 * Members of choice groups the student will NOT take.
 *
 * For each group: if any member is taken or in progress, the others are
 * skipped. Otherwise one member is kept — the one with the fewest pending
 * transitive requirements (ties → first in catalogue order) — and the rest are
 * skipped.
 */
export function skippedAlternatives(
  courses: Course[],
  takenIds: Set<string>,
  currentIds: Set<string>,
  pendingAncestorCount: (id: string) => number,
): Set<string> {
  const groups = new Map<string, Course[]>();
  for (const c of courses) {
    if (!c.choiceGroup) continue;
    if (!groups.has(c.choiceGroup)) groups.set(c.choiceGroup, []);
    groups.get(c.choiceGroup)!.push(c);
  }

  const skipped = new Set<string>();
  for (const members of groups.values()) {
    const done = members.filter((m) => takenIds.has(m.id) || currentIds.has(m.id));
    let keep: Set<string>;
    if (done.length > 0) {
      keep = new Set(done.map((m) => m.id));
    } else {
      let best = members[0];
      let bestCost = pendingAncestorCount(best.id);
      for (const m of members.slice(1)) {
        const cost = pendingAncestorCount(m.id);
        if (cost < bestCost) {
          best = m;
          bestCost = cost;
        }
      }
      keep = new Set([best.id]);
    }
    for (const m of members) if (!keep.has(m.id)) skipped.add(m.id);
  }
  return skipped;
}

/**
 * Courses still to take: non-group courses not in `doneIds`, plus each choice
 * group none of whose members is in `doneIds`.
 */
export function pendingCount(courses: Course[], doneIds: Set<string>): number {
  const groupDone = new Map<string, boolean>();
  let n = 0;
  for (const c of courses) {
    if (c.choiceGroup) {
      groupDone.set(c.choiceGroup, (groupDone.get(c.choiceGroup) ?? false) || doneIds.has(c.id));
    } else if (!doneIds.has(c.id)) {
      n++;
    }
  }
  for (const done of groupDone.values()) if (!done) n++;
  return n;
}
