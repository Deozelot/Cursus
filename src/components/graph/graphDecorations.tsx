import { memo } from 'react';
import type { Node, NodeTypes } from '@xyflow/react';

import { courses as allCourses } from '../../data/courses';
import { COL_WIDTH, HEADER_Y, NODE_HEIGHT, NODE_WIDTH, ROW_HEIGHT } from '../../utils/graph';
import type { ScheduledSemester } from '../../utils/scheduler';

const ORIG_SEMESTER_CREDITS = [15, 18, 18, 18, 17, 18, 16, 14];
const HEADER_WIDTH = NODE_WIDTH;
const HEADER_X_OFFSET = Math.floor((COL_WIDTH - 4 - HEADER_WIDTH) / 2) + 2;
export const LANE_BOTTOM_PAD = 40;

export const LaneNode = memo(() => <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }} />);

export const GhostNode = memo(() => (
  <div
    style={{
      width: '100%',
      height: '100%',
      border: '2px dashed rgba(255,255,255,0.22)',
      borderRadius: 7,
      background: 'rgba(255,255,255,0.04)',
      pointerEvents: 'none',
      boxSizing: 'border-box',
    }}
  />
));

export const PlaceholderNode = memo(() => (
  <div
    style={{
      width: '100%',
      height: '100%',
      border: '2px dashed #a78bfa',
      borderRadius: 7,
      background: 'rgba(167,139,250,0.08)',
      pointerEvents: 'none',
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <span style={{ color: '#a78bfa', fontSize: 13, fontWeight: 600, opacity: 0.8, userSelect: 'none' }}>
      soltar aquí
    </span>
  </div>
));

export function createGraphNodeTypes(courseNode: NodeTypes[string]): NodeTypes {
  return {
    course: courseNode as NodeTypes[string],
    lane: LaneNode as NodeTypes[string],
    ghost: GhostNode as NodeTypes[string],
    placeholder: PlaceholderNode as NodeTypes[string],
  };
}

function makeHeaderNode(
  id: string,
  x: number,
  label: string,
  sub: string,
  clickable = false,
): Node {
  return {
    id,
    type: 'default',
    position: { x: x + HEADER_X_OFFSET, y: 4 },
    data: { label: `${label}\n${sub}` },
    style: {
      background: clickable ? '#1e3347' : '#1a2744',
      border: clickable ? '1px solid #fbbf2466' : '1px solid #2d4a6e',
      borderRadius: 6,
      color: clickable ? '#fbbf24' : '#93c5fd',
      fontSize: 20,
      fontWeight: 700,
      padding: '6px 12px',
      pointerEvents: clickable ? 'auto' : 'none',
      cursor: clickable ? 'pointer' : 'default',
      width: 190,
      textAlign: 'center',
      whiteSpace: 'pre-wrap',
      lineHeight: 1.5,
    },
    selectable: false,
    draggable: false,
  };
}

function laneHeight(courseCount: number) {
  if (courseCount === 0) return HEADER_Y + LANE_BOTTOM_PAD;
  return HEADER_Y + (courseCount - 1) * ROW_HEIGHT + NODE_HEIGHT + LANE_BOTTOM_PAD;
}

function makeLaneNode(id: string, colX: number, index: number, height: number): Node {
  return {
    id,
    type: 'lane',
    position: { x: colX + 2, y: -20 },
    data: {},
    style: {
      width: COL_WIDTH - 4,
      height,
      background: index % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 8,
      pointerEvents: 'none',
    },
    selectable: false,
    draggable: false,
    zIndex: -1,
  };
}

export function buildHeaderNodes(
  plan: ScheduledSemester[] | null,
  takenCount: number,
  currentCount: number,
  markMode: boolean,
): Node[] {
  if (plan) {
    const headers: Node[] = [];

    if (takenCount > 0) {
      headers.push(
        makeHeaderNode('header-tomadas', -2 * COL_WIDTH, '✓ Tomadas', `${takenCount} materia${takenCount > 1 ? 's' : ''}`),
      );
    }

    if (currentCount > 0) {
      headers.push(
        makeHeaderNode('header-encurso', -COL_WIDTH, '► En curso', `${currentCount} materia${currentCount > 1 ? 's' : ''}`),
      );
    }

    for (const semester of plan) {
      headers.push(
        makeHeaderNode(
          `header-plan-${semester.semester}`,
          (semester.semester - 1) * COL_WIDTH,
          `Semestre ${semester.semester}`,
          `${semester.totalCredits} cr · ${semester.courses.length} mat.`,
          markMode,
        ),
      );
    }

    return headers;
  }

  return Array.from({ length: 8 }, (_, index) =>
    makeHeaderNode(
      `header-orig-${index + 1}`,
      index * COL_WIDTH,
      `Semestre ${index + 1}`,
      `${ORIG_SEMESTER_CREDITS[index]} cr`,
      markMode,
    ),
  );
}

export function buildLaneNodes(
  plan: ScheduledSemester[] | null,
  takenCount: number,
  currentCount: number,
  hideTaken: boolean,
): Node[] {
  if (plan) {
    const lanes: Node[] = [];
    if (takenCount > 0 && !hideTaken) {
      lanes.push(makeLaneNode('lane-tomadas', -2 * COL_WIDTH, 0, laneHeight(takenCount)));
    }
    if (currentCount > 0) {
      lanes.push(makeLaneNode('lane-encurso', -COL_WIDTH, 1, laneHeight(currentCount)));
    }
    for (const semester of plan) {
      lanes.push(
        makeLaneNode(
          `lane-plan-${semester.semester}`,
          (semester.semester - 1) * COL_WIDTH,
          semester.semester + 1,
          laneHeight(semester.courses.length),
        ),
      );
    }
    return lanes;
  }

  const countBySem = allCourses.reduce((map, course) => {
    map.set(course.semester, (map.get(course.semester) ?? 0) + 1);
    return map;
  }, new Map<number, number>());

  return Array.from({ length: 8 }, (_, index) => {
    const semester = index + 1;
    return makeLaneNode(`lane-orig-${semester}`, index * COL_WIDTH, index, laneHeight(countBySem.get(semester) ?? 0));
  });
}

export function buildTranslateExtent(
  plan: ScheduledSemester[] | null,
  takenCount: number,
  currentCount: number,
  hideTaken: boolean,
): [[number, number], [number, number]] {
  const pad = 80;
  const hasTomadas = plan !== null && takenCount > 0 && !hideTaken;
  const hasCurrent = plan !== null && currentCount > 0;
  const xMin = (hasTomadas ? -2 * COL_WIDTH : hasCurrent ? -COL_WIDTH : 0) - pad;
  const numSemCols = plan ? plan.length : 8;
  const xMax = (numSemCols - 1) * COL_WIDTH + NODE_WIDTH + pad;

  const maxPerCol = plan
    ? Math.max(0, ...plan.map((semester) => semester.courses.length), hasTomadas ? takenCount : 0)
    : Math.max(
        0,
        ...Array.from(
          allCourses.reduce((map, course) => {
            map.set(course.semester, (map.get(course.semester) ?? 0) + 1);
            return map;
          }, new Map<number, number>()).values(),
        ),
      );

  const yMax = HEADER_Y + maxPerCol * ROW_HEIGHT + NODE_HEIGHT + pad;
  return [[xMin, -pad], [xMax, yMax]];
}

export function makeGhostNode(position: { x: number; y: number }): Node {
  return {
    id: 'ghost-origin',
    type: 'ghost',
    position,
    data: {},
    style: { width: NODE_WIDTH, height: NODE_HEIGHT },
    draggable: false,
    selectable: false,
    focusable: false,
    zIndex: -1,
  };
}

export function makePlaceholderNode(position: { x: number; y: number }): Node {
  return {
    id: 'placeholder-preview',
    type: 'placeholder',
    position,
    data: {},
    style: { width: NODE_WIDTH, height: NODE_HEIGHT },
    draggable: false,
    selectable: false,
    focusable: false,
    zIndex: 5,
  };
}