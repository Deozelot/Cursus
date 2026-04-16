import type { Course, AreaType, CourseNodeData, CourseFlowNode } from '../types';
import { AREA_ORDER } from '../types';
import type { Edge } from '@xyflow/react';

// Layout constants
const NODE_WIDTH = 210;
const NODE_HEIGHT = 95;
const COL_WIDTH = 270;   // horizontal spacing between semester columns
const ROW_HEIGHT = 115;  // vertical spacing between nodes
const HEADER_Y = 70;     // top margin for semester header labels

/**
 * Returns all transitive prerequisite IDs for a given course (ancestors).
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
 * Returns all transitive dependent IDs for a given course (descendants).
 */
export function getDescendants(courseId: string, allCourses: Course[]): Set<string> {
  // Build a reverse adjacency map: id → courses that require it
  const dependents = new Map<string, string[]>();
  for (const course of allCourses) {
    for (const prereq of course.prerequisites) {
      if (!dependents.has(prereq)) dependents.set(prereq, []);
      dependents.get(prereq)!.push(course.id);
    }
  }

  const visited = new Set<string>();

  function dfs(id: string) {
    const deps = dependents.get(id) ?? [];
    for (const dep of deps) {
      if (!visited.has(dep)) {
        visited.add(dep);
        dfs(dep);
      }
    }
  }

  dfs(courseId);
  return visited;
}

/**
 * Computes (x, y) positions for each course node.
 * Courses are placed in semester columns, sorted within each column
 * by area priority then alphabetically.
 */
export function computePositions(courses: Course[]): Map<string, { x: number; y: number }> {
  const areaPriority = Object.fromEntries(AREA_ORDER.map((a, i) => [a, i])) as Record<AreaType, number>;

  // Group by semester
  const bySemester = new Map<number, Course[]>();
  for (const c of courses) {
    if (!bySemester.has(c.semester)) bySemester.set(c.semester, []);
    bySemester.get(c.semester)!.push(c);
  }

  const positions = new Map<string, { x: number; y: number }>();

  bySemester.forEach((semCourses, semester) => {
    const sorted = [...semCourses].sort((a, b) => {
      const diff = areaPriority[a.area] - areaPriority[b.area];
      if (diff !== 0) return diff;
      return a.id.localeCompare(b.id);
    });

    sorted.forEach((course, idx) => {
      positions.set(course.id, {
        x: (semester - 1) * COL_WIDTH,
        y: HEADER_Y + idx * ROW_HEIGHT,
      });
    });
  });

  return positions;
}

/**
 * Builds React Flow nodes and edges from course data.
 */
export function buildGraph(
  courses: Course[],
  selectedId: string | null,
  ancestors: Set<string>,
  descendants: Set<string>,
  hiddenAreas: Set<AreaType>,
  onSelect: (id: string) => void,
): { nodes: CourseFlowNode[]; edges: Edge[] } {
  const positions = computePositions(courses);
  const anySelected = selectedId !== null;

  const nodes: CourseFlowNode[] = courses
    .filter((c) => !hiddenAreas.has(c.area))
    .map((course) => {
      const pos = positions.get(course.id) ?? { x: 0, y: 0 };

      let highlight: CourseNodeData['highlight'] = null;
      let dimmed = false;

      if (selectedId === course.id) {
        highlight = 'selected';
      } else if (ancestors.has(course.id)) {
        highlight = 'prereq';
      } else if (descendants.has(course.id)) {
        highlight = 'dependent';
      } else if (anySelected) {
        dimmed = true;
      }

      return {
        id: course.id,
        type: 'course',
        position: pos,
        data: { course, highlight, dimmed, onSelect },
        style: { width: NODE_WIDTH, height: NODE_HEIGHT },
        draggable: true,
      };
    });

  // Build a set of visible node IDs for edge filtering
  const visibleIds = new Set(nodes.map((n) => n.id));

  const edges: Edge[] = [];
  for (const course of courses) {
    if (!visibleIds.has(course.id)) continue;
    for (const prereqId of course.prerequisites) {
      if (!visibleIds.has(prereqId)) continue;

      const isHighlighted =
        (selectedId === course.id && ancestors.has(prereqId)) ||
        (selectedId === prereqId && descendants.has(course.id)) ||
        (selectedId === course.id && prereqId === course.id) ||
        // direct edge involving selected node
        prereqId === selectedId ||
        course.id === selectedId;

      edges.push({
        id: `${prereqId}->${course.id}`,
        source: prereqId,
        target: course.id,
        type: 'smoothstep',
        animated: isHighlighted,
        style: {
          stroke: isHighlighted ? '#f59e0b' : anySelected ? '#9ca3af44' : '#9ca3af',
          strokeWidth: isHighlighted ? 2.5 : 1,
        },
        markerEnd: {
          type: 'arrowclosed' as const,
          color: isHighlighted ? '#f59e0b' : anySelected ? '#9ca3af44' : '#9ca3af',
          width: 16,
          height: 16,
        },
      });
    }
  }

  return { nodes, edges };
}

export { NODE_WIDTH, NODE_HEIGHT, COL_WIDTH };
