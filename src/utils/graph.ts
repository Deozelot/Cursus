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

// ── Graph traversal helpers ───────────────────────────────────────────────────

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

  const effectiveSemester = (c: Course): number => {
    if (showPlan) {
      if (takenIds?.has(c.id)) return -1;           // "Tomadas" column at x = -2*COL_WIDTH
      if (currentIds?.has(c.id)) return 0;          // "En curso" column at x = -COL_WIDTH
      return plannedSemesterMap?.get(c.id) ?? 1;    // fallback to first plan semester
    }
    return c.semester;
  };

  // Group by effective semester
  const bySemester = new Map<number, Course[]>();
  for (const c of courses) {
    const sem = effectiveSemester(c);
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
    .map((course) => {
      const pos = positions.get(course.id) ?? { x: 0, y: 0 };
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
          current,
          markMode,
          plannedSemester,
          violation: violatingIds.has(course.id),
          dragDropMode,
          onSelect,
        },
        style: { width: NODE_WIDTH, height: NODE_HEIGHT },
        draggable: dragDropMode && !taken && !current,
      };
    });

  const visibleIds = new Set(nodes.map((n) => n.id));

  const edges: Edge[] = [];
  for (const course of courses) {
    if (!visibleIds.has(course.id)) continue;
    for (const prereqId of course.prerequisites) {
      if (!visibleIds.has(prereqId)) continue;

      const bothDone =
        (takenIds.has(course.id) || currentIds.has(course.id)) &&
        (takenIds.has(prereqId) || currentIds.has(prereqId));
      const isHighlighted =
        !bothDone &&
        (prereqId === selectedId || course.id === selectedId);

      const mutedColor = takenIds.has(course.id) && takenIds.has(prereqId)
        ? '#16a34a55'
        : '#3b82f655';

      edges.push({
        id: `${prereqId}->${course.id}`,
        source: prereqId,
        target: course.id,
        type: 'smoothstep',
        animated: isHighlighted,
        style: {
          stroke: bothDone
            ? mutedColor
            : isHighlighted
            ? '#f59e0b'
            : anySelected
            ? '#9ca3af33'
            : '#9ca3af',
          strokeWidth: isHighlighted ? 2.5 : 1,
        },
        markerEnd: {
          type: 'arrowclosed' as const,
          color: bothDone
            ? mutedColor
            : isHighlighted
            ? '#f59e0b'
            : anySelected
            ? '#9ca3af33'
            : '#9ca3af',
          width: 16,
          height: 16,
        },
      });
    }
  }

  return { nodes, edges };
}
