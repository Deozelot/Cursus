import type { Course, AreaType, CourseNodeData, CourseFlowNode } from '../types';
import { AREA_ORDER } from '../types';
import type { Edge } from '@xyflow/react';

// ── Layout constants ──────────────────────────────────────────────────────────

export const NODE_WIDTH = 220;
export const NODE_HEIGHT = 135;
export const COL_WIDTH = 270;   // horizontal gap between semester columns
export const ROW_HEIGHT = 160;  // vertical gap between node rows
export const HEADER_Y = 70;     // top margin reserved for semester header labels

// Horizontal offset to center a node inside its lane (lane width = COL_WIDTH - 4)
export const NODE_X_OFFSET = Math.floor((COL_WIDTH - 4 - NODE_WIDTH) / 2) + 2; // = 25

// ── Position calculation ──────────────────────────────────────────────────────

interface PositionOptions {
  /** Courses the student already completed. When showPlan, they go in column -1 ("Tomadas"). */
  takenIds?: Set<string>;
  /** Courses the student is currently enrolled in. When showPlan, they go in column 0 ("En curso"). */
  currentIds?: Set<string>;
  /** Plan semester assigned by the scheduler (courseId → planSemester). */
  plannedSemesterMap?: Map<string, number>;
  /** When true, use plan semesters / taken/current columns for positioning. */
  showPlan?: boolean;
}

/**
 * Computes (x, y) positions for every course node.
 *
 * Normal mode:  x = (course.semester − 1) × COL_WIDTH
 * Plan mode:
 *   taken courses   → column -1  at x = −2 × COL_WIDTH
 *   current courses → column  0  at x = −COL_WIDTH
 *   other courses   → x = (plannedSemester − 1) × COL_WIDTH
 *   courses not in the plan (skipped choice-group alternatives, cycles) → no position
 *
 * General formula: x = (effectiveSemester − 1) × COL_WIDTH
 */
export function computePositions(
  courses: Course[],
  { takenIds, currentIds, plannedSemesterMap, showPlan }: PositionOptions = {},
): Map<string, { x: number; y: number }> {
  const areaPriority = Object.fromEntries(AREA_ORDER.map((a, i) => [a, i])) as Record<
    AreaType,
    number
  >;

  const effectiveSemester = (c: Course): number | null => {
    if (showPlan) {
      if (takenIds?.has(c.id)) return -1;           // "Tomadas" column at x = -2*COL_WIDTH
      if (currentIds?.has(c.id)) return 0;          // "En curso" column at x = -COL_WIDTH
      return plannedSemesterMap?.get(c.id) ?? null; // not in the plan (e.g. skipped alternative)
    }
    return c.semester;
  };

  // Group by effective semester; courses without one get no position
  const bySemester = new Map<number, Course[]>();
  for (const c of courses) {
    const sem = effectiveSemester(c);
    if (sem === null) continue;
    if (!bySemester.has(sem)) bySemester.set(sem, []);
    bySemester.get(sem)!.push(c);
  }

  const positions = new Map<string, { x: number; y: number }>();

  bySemester.forEach((semCourses, semester) => {
    const sorted = [...semCourses].sort((a, b) => {
      const diff = areaPriority[a.area] - areaPriority[b.area];
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    });

    // General formula works for all: -1 → -2*COL_WIDTH, 0 → -COL_WIDTH, 1 → 0, etc.
    const colX = (semester - 1) * COL_WIDTH;

    sorted.forEach((course, idx) => {
      positions.set(course.id, { x: colX + NODE_X_OFFSET, y: HEADER_Y + idx * ROW_HEIGHT });
    });
  });

  return positions;
}

// ── Main graph builder ────────────────────────────────────────────────────────

/**
 * Builds the complete set of React Flow nodes and edges from course data.
 *
 * @param courses           Full course catalogue
 * @param selectedId        Currently focused course; drives ancestor/descendant highlighting
 * @param ancestors         Transitive prerequisites of selectedId (shown in blue)
 * @param descendants       Transitive dependents of selectedId (shown in red)
 * @param hiddenAreas       Areas whose nodes are filtered out entirely
 * @param takenIds          Completed courses — green badge, muted edges
 * @param currentIds        In-progress courses — blue badge
 * @param markMode          When true, node clicks toggle taken/current instead of selecting
 * @param plannedSemesterMap courseId → planned semester (null when no plan is active)
 * @param showPlan          If true, position nodes by plan semester rather than catalogue semester
 * @param hideTaken         When true, taken courses are excluded from the node list
 * @param searchMatchIds    When non-null, non-matching nodes are dimmed; null means no filter
 * @param onSelect          Callback fired when the user clicks a node (receives course id)
 * @param violatingIds      Courses whose prerequisites appear in the same or a later semester
 * @param dragDropMode      Enables draggable nodes and the ghost/placeholder drag UX
 * @param satisfiedViaCodes Taken courses completed with a new-plan course → that course's code
 */
export function buildGraph(
  courses: Course[],
  selectedId: string | null,
  ancestors: Set<string>,
  descendants: Set<string>,
  hiddenAreas: Set<AreaType>,
  takenIds: Set<string>,
  currentIds: Set<string>,
  markMode: boolean,
  plannedSemesterMap: Map<string, number> | null,
  showPlan: boolean,
  hideTaken: boolean,
  searchMatchIds: Set<string> | null,
  onSelect: (id: string) => void,
  violatingIds: Set<string> = new Set(),
  dragDropMode = false,
  satisfiedViaCodes: Map<string, string> = new Map(),
): { nodes: CourseFlowNode[]; edges: Edge[] } {
  const positions = computePositions(courses, {
    takenIds,
    currentIds,
    plannedSemesterMap: plannedSemesterMap ?? undefined,
    showPlan,
  });

  const anySelected = selectedId !== null;

  const nodes: CourseFlowNode[] = courses
    .filter((c) => !hiddenAreas.has(c.area))
    .filter((c) => !hideTaken || !takenIds.has(c.id))
    .filter((c) => positions.has(c.id))
    .map((course) => {
      const pos = positions.get(course.id)!;
      const taken = takenIds.has(course.id);
      const current = !taken && currentIds.has(course.id);

      let highlight: CourseNodeData['highlight'] = null;
      let dimmed = false;

      // Don't highlight taken or current-semester courses
      if (!taken && !current) {
        if (selectedId === course.id) {
          highlight = 'selected';
        } else if (ancestors.has(course.id)) {
          highlight = 'prereq';
        } else if (descendants.has(course.id)) {
          highlight = 'dependent';
        } else if (anySelected) {
          dimmed = true;
        }
      }

      if (searchMatchIds !== null && !searchMatchIds.has(course.id)) {
        dimmed = true;
        highlight = null;
      }

      const plannedSemester = plannedSemesterMap?.get(course.id) ?? null;

      return {
        id: course.id,
        type: 'course' as const,
        position: pos,
        data: {
          course,
          highlight,
          dimmed,
          taken,
          satisfiedVia: taken ? (satisfiedViaCodes.get(course.id) ?? null) : null,
          current,
          markMode,
          plannedSemester,
          violation: violatingIds.has(course.id),
          dragDropMode,
          onSelect,
        },
        style: { width: NODE_WIDTH, height: NODE_HEIGHT },
        draggable: dragDropMode && !taken,
      };
    });

  const visibleIds = new Set(nodes.map((n) => n.id));

  const edges: Edge[] = [];
  for (const course of courses) {
    if (!visibleIds.has(course.id)) continue;
    const reqs: Array<{ id: string; coreq: boolean }> = [
      ...course.prerequisites.map((id) => ({ id, coreq: false })),
      ...(course.corequisites ?? []).map((id) => ({ id, coreq: true })),
    ];
    for (const { id: reqId, coreq } of reqs) {
      if (!visibleIds.has(reqId)) continue;

      const bothDone =
        (takenIds.has(course.id) || currentIds.has(course.id)) &&
        (takenIds.has(reqId) || currentIds.has(reqId));
      const isHighlighted =
        !bothDone &&
        (reqId === selectedId || course.id === selectedId);

      const mutedColor = takenIds.has(course.id) && takenIds.has(reqId)
        ? '#16a34a55'
        : '#3b82f655';

      const color = bothDone
        ? mutedColor
        : isHighlighted
        ? '#f59e0b'
        : anySelected
        ? '#9ca3af33'
        : '#9ca3af';

      edges.push({
        // Corequisite edges use a distinct id so they never collide with a prerequisite edge
        id: coreq ? `${reqId}~>${course.id}` : `${reqId}->${course.id}`,
        source: reqId,
        target: course.id,
        type: 'smoothstep',
        // Dashed corequisite edges keep their dash; the animated dash would hide the distinction
        animated: isHighlighted && !coreq,
        style: {
          stroke: color,
          strokeWidth: isHighlighted ? 2.5 : 1,
          ...(coreq ? { strokeDasharray: '6 4' } : {}),
        },
        markerEnd: {
          type: 'arrowclosed' as const,
          color,
          width: 16,
          height: 16,
        },
      });
    }
  }

  return { nodes, edges };
}
