import type { Course } from '../types';
import {
  INFRA_EQUIVALENCES,
  INFRA_SCENARIOS,
  OLD_EP,
  TABLE_EQUIVALENCES,
} from '../data/transition';
import type { Equivalence, InfraScenario, InfraScenarioId } from '../data/transition';

/**
 * Infrastructure scenario that applies, from the OLD infrastructure courses the
 * student has actually taken (or is taking) — courses satisfied through a new
 * course must be excluded by the caller, or the scenario would shift under them.
 *
 * Returns null when no scenario applies: ISIS-3204 already taken (old sequence
 * complete) or an inconsistent combination (ISIS-2203 without ISIS-1304).
 */
export function activeInfraScenario(seenOld: Set<string>): InfraScenario | null {
  if (seenOld.has('ISIS-3204')) return null;
  const s1304 = seenOld.has('ISIS-1304');
  const s2203 = seenOld.has('ISIS-2203');
  let id: InfraScenarioId | null;
  if (s1304 && s2203) id = 3;
  else if (s1304) id = 2;
  else if (s2203) id = null;
  else id = 1;
  return INFRA_SCENARIOS.find((s) => s.id === id) ?? null;
}

function matchesOld(eq: Equivalence, oldCourse: Course): boolean {
  return eq.oldId === oldCourse.id || (eq.oldId === OLD_EP && oldCourse.code === 'EP');
}

/**
 * New-plan courses that count as `oldCourse` in the 2024 plan.
 * Infrastructure rows are limited to `scenario` when one applies.
 */
export function newOptionsForOld(oldCourse: Course, scenario: InfraScenario | null): Equivalence[] {
  const table = TABLE_EQUIVALENCES.filter((eq) => matchesOld(eq, oldCourse));
  const infra = INFRA_EQUIVALENCES.filter(
    (eq) => matchesOld(eq, oldCourse) && scenario !== null && eq.scenario === scenario.id,
  );
  return [...table, ...infra];
}

/** Old-plan courses (or OLD_EP) that a new-plan course can count as, across all scenarios. */
export function oldTargetsForNew(newId: string): Equivalence[] {
  return [...TABLE_EQUIVALENCES, ...INFRA_EQUIVALENCES].filter((eq) => eq.newId === newId);
}
