import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useNodesInitialized,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import type { Node, Edge, NodeTypes } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import CourseNode from './CourseNode';
import { buildGraph, COL_WIDTH, NODE_WIDTH, NODE_HEIGHT, NODE_X_OFFSET, ROW_HEIGHT, HEADER_Y } from '../utils/graph';
import { courses as allCourses } from '../data/courses';
import type { AreaType, CourseNodeData } from '../types';
import { AREA_META } from '../types';
import type { ScheduledSemester, PlanResult } from '../utils/scheduler';
import { buildPlannedSemesterMap } from '../utils/scheduler';

// ── Lane background node ──────────────────────────────────────────────────────

const LaneNode = memo(() => (
  <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }} />
));

const GhostNode = memo(() => (
  <div style={{
    width: '100%', height: '100%',
    border: '2px dashed rgba(255,255,255,0.22)',
    borderRadius: 7,
    background: 'rgba(255,255,255,0.04)',
    pointerEvents: 'none',
    boxSizing: 'border-box',
  }} />
));

const PlaceholderNode = memo(() => (
  <div style={{
    width: '100%', height: '100%',
    border: '2px dashed #a78bfa',
    borderRadius: 7,
    background: 'rgba(167,139,250,0.08)',
    pointerEvents: 'none',
    boxSizing: 'border-box',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}>
    <span style={{ color: '#a78bfa', fontSize: 13, fontWeight: 600, opacity: 0.8, userSelect: 'none' }}>
      soltar aquí
    </span>
  </div>
));

const nodeTypes: NodeTypes = {
  course:      CourseNode      as NodeTypes[string],
  lane:        LaneNode        as NodeTypes[string],
  ghost:       GhostNode       as NodeTypes[string],
  placeholder: PlaceholderNode as NodeTypes[string],
};

// ── Semester header node builders ─────────────────────────────────────────────

const ORIG_SEMESTER_CREDITS = [15, 18, 18, 18, 17, 18, 16, 14];
const HEADER_WIDTH = NODE_WIDTH;
// Centers the header inside its lane (lane = col_x+2 … col_x+COL_WIDTH-2)
const HEADER_X_OFFSET = Math.floor((COL_WIDTH - 4 - HEADER_WIDTH) / 2) + 2; // = 40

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

function buildHeaderNodes(
  plan: ScheduledSemester[] | null,
  takenCount: number,
  currentCount: number,
  markMode: boolean,
): Node[] {
  if (plan) {
    const headers: Node[] = [];

    if (takenCount > 0) {
      headers.push(
        makeHeaderNode(
          'header-tomadas',
          -2 * COL_WIDTH,
          '✓ Tomadas',
          `${takenCount} materia${takenCount > 1 ? 's' : ''}`,
          false,
        ),
      );
    }

    if (currentCount > 0) {
      headers.push(
        makeHeaderNode(
          'header-encurso',
          -COL_WIDTH,
          '► En curso',
          `${currentCount} materia${currentCount > 1 ? 's' : ''}`,
          false,
        ),
      );
    }

    for (const s of plan) {
      headers.push(
        makeHeaderNode(
          `header-plan-${s.semester}`,
          (s.semester - 1) * COL_WIDTH,
          `Semestre ${s.semester}`,
          `${s.totalCredits} cr · ${s.courses.length} mat.`,
          markMode,
        ),
      );
    }

    return headers;
  }

  return Array.from({ length: 8 }, (_, i) =>
    makeHeaderNode(
      `header-orig-${i + 1}`,
      i * COL_WIDTH,
      `Semestre ${i + 1}`,
      `${ORIG_SEMESTER_CREDITS[i]} cr`,
      markMode,
    ),
  );
}

// ── Lane background node builders ─────────────────────────────────────────────

const LANE_BOTTOM_PAD = 40;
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
      background:
        index % 2 === 0
          ? 'rgba(255,255,255,0.025)'
          : 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 8,
      pointerEvents: 'none',
    },
    selectable: false,
    draggable: false,
    zIndex: -1,
  };
}

function buildLaneNodes(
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
    for (const s of plan) {
      lanes.push(makeLaneNode(
        `lane-plan-${s.semester}`,
        (s.semester - 1) * COL_WIDTH,
        s.semester + 1,
        laneHeight(s.courses.length),
      ));
    }
    return lanes;
  }

  // Normal mode: count courses per semester from the full catalogue
  const countBySem = allCourses.reduce((m, c) => {
    m.set(c.semester, (m.get(c.semester) ?? 0) + 1);
    return m;
  }, new Map<number, number>());

  return Array.from({ length: 8 }, (_, i) => {
    const sem = i + 1;
    return makeLaneNode(`lane-orig-${sem}`, i * COL_WIDTH, i, laneHeight(countBySem.get(sem) ?? 0));
  });
}

// ── Graph inner component ─────────────────────────────────────────────────────

interface GraphProps {
  selectedId: string | null;
  ancestors: Set<string>;
  descendants: Set<string>;
  hiddenAreas: Set<AreaType>;
  takenIds: Set<string>;
  currentIds: Set<string>;
  markMode: boolean;
  hideTaken: boolean;
  plan: PlanResult | null;
  searchMatchIds: Set<string> | null;
  onSelectCourse: (id: string | null) => void;
  onHeaderSemesterClick: (headerId: string) => void;
  dragDropMode?: boolean;
  violatingIds?: Set<string>;
  onCourseDrop?: (courseId: string, targetSemester: number) => void;
  showMiniMap?: boolean;
}

function GraphInner({
  selectedId,
  ancestors,
  descendants,
  hiddenAreas,
  takenIds,
  currentIds,
  markMode,
  hideTaken,
  plan,
  searchMatchIds,
  onSelectCourse,
  onHeaderSemesterClick,
  dragDropMode = false,
  violatingIds = new Set(),
  onCourseDrop,
  showMiniMap = true,
}: GraphProps) {
  const { fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const initialFitDone = useRef(false);
  const prevShowPlan = useRef(false);
  const draggingInfo = useRef<{ id: string; originalPos: { x: number; y: number } } | null>(null);
  const currentHoverSem = useRef<number | null>(null);

  const handleSelect = useCallback(
    (id: string) => onSelectCourse(selectedId === id ? null : id),
    [selectedId, onSelectCourse],
  );

  const plannedSemesterMap = useMemo(
    () => (plan ? buildPlannedSemesterMap(plan.semesters) : null),
    [plan],
  );

  const showPlan = plan !== null;

  const { nodes: courseNodes, edges: courseEdges } = useMemo(
    () =>
      buildGraph(
        allCourses,
        selectedId,
        ancestors,
        descendants,
        hiddenAreas,
        takenIds,
        currentIds,
        markMode,
        plannedSemesterMap,
        showPlan,
        hideTaken,
        searchMatchIds,
        handleSelect,
        violatingIds,
        dragDropMode,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedId, ancestors, descendants, hiddenAreas, takenIds, currentIds, markMode, plannedSemesterMap, showPlan, hideTaken, searchMatchIds, handleSelect, violatingIds, dragDropMode],
  );

  const headerNodes = useMemo(
    () => buildHeaderNodes(plan?.semesters ?? null, takenIds.size, currentIds.size, markMode),
    [plan, takenIds.size, currentIds.size, markMode],
  );

  const handleNodeClick = useCallback(
    (_: unknown, node: Node) => {
      if (markMode && node.id.startsWith('header-') && node.id !== 'header-tomadas') {
        onHeaderSemesterClick(node.id);
      }
    },
    [markMode, onHeaderSemesterClick],
  );

  const handleNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      if (!dragDropMode || node.type !== 'course' || !onCourseDrop || !plan) return;
      const maxSem = plan.semesters.length;
      const rawSem = Math.round((node.position.x - NODE_X_OFFSET) / COL_WIDTH) + 1;
      const targetSem = Math.max(1, Math.min(maxSem, rawSem));
      onCourseDrop(node.id, targetSem);
    },
    [dragDropMode, onCourseDrop, plan],
  );

  const laneNodes = useMemo(
    () => buildLaneNodes(plan?.semesters ?? null, takenIds.size, currentIds.size, hideTaken),
    [plan, takenIds.size, currentIds.size, hideTaken],
  );

  const allNodes = useMemo(
    () => [...laneNodes, ...headerNodes, ...(courseNodes as Node[])],
    [laneNodes, headerNodes, courseNodes],
  );

  const translateExtent = useMemo((): [[number, number], [number, number]] => {
    const pad = 80;
    const hasTomadas = plan !== null && takenIds.size > 0 && !hideTaken;
    const hasCurrent = plan !== null && currentIds.size > 0;
    const xMin = (hasTomadas ? -2 * COL_WIDTH : hasCurrent ? -COL_WIDTH : 0) - pad;
    const numSemCols = plan ? plan.semesters.length : 8;
    const xMax = (numSemCols - 1) * COL_WIDTH + NODE_WIDTH + pad;
    // compute y based on actual max courses per column
    const maxPerCol = plan
      ? Math.max(...plan.semesters.map((s) => s.courses.length), hasTomadas ? takenIds.size : 0)
      : Math.max(
          ...Array.from(
            allCourses.reduce((m, c) => {
              m.set(c.semester, (m.get(c.semester) ?? 0) + 1);
              return m;
            }, new Map<number, number>()).values(),
          ),
        );
    const yMax = HEADER_Y + maxPerCol * ROW_HEIGHT + NODE_HEIGHT + pad;
    return [[xMin, -pad], [xMax, yMax]];
  }, [plan, takenIds.size, hideTaken]);

  const [nodes, setNodes, onNodesChange] = useNodesState(allNodes);
  const [edgeState, setEdges, onEdgesChange] = useEdgesState<Edge>(courseEdges);

  const courseCountInSem = useCallback((semNumber: number, excludeId: string): number => {
    if (!plan) return 0;
    const sem = plan.semesters.find((s) => s.semester === semNumber);
    return sem ? sem.courses.filter((c) => c.id !== excludeId).length : 0;
  }, [plan]);

  const handleNodeDragStart = useCallback((_: unknown, node: Node) => {
    if (!dragDropMode || node.type !== 'course') return;
    draggingInfo.current = { id: node.id, originalPos: { x: node.position.x, y: node.position.y } };
    currentHoverSem.current = null;
    setNodes((prev) => [
      ...prev,
      {
        id: 'ghost-origin',
        type: 'ghost',
        position: { x: node.position.x, y: node.position.y },
        data: {},
        style: { width: NODE_WIDTH, height: NODE_HEIGHT },
        draggable: false,
        selectable: false,
        focusable: false,
        zIndex: -1,
      } as Node,
    ]);
  }, [dragDropMode, setNodes]);

  const handleNodeDrag = useCallback((_: unknown, node: Node) => {
    if (!dragDropMode || !draggingInfo.current || !plan) return;
    const maxSem = plan.semesters.length;
    const rawSem = Math.round((node.position.x - NODE_X_OFFSET) / COL_WIDTH) + 1;
    const hoverSem = rawSem >= 1 && rawSem <= maxSem ? rawSem : null;

    if (hoverSem === currentHoverSem.current) return;
    currentHoverSem.current = hoverSem;

    setNodes((prev) => {
      const base = prev.filter((n) => n.id !== 'placeholder-preview');
      if (hoverSem === null) return base;

      const insertIdx = courseCountInSem(hoverSem, draggingInfo.current!.id);
      const placeholderX = (hoverSem - 1) * COL_WIDTH + NODE_X_OFFSET;
      const placeholderY = HEADER_Y + insertIdx * ROW_HEIGHT;

      const withLane = base.map((n) => {
        if (n.id !== `lane-plan-${hoverSem}`) return n;
        const needed = HEADER_Y + insertIdx * ROW_HEIGHT + NODE_HEIGHT + LANE_BOTTOM_PAD;
        const current = (n.style?.height as number) ?? 0;
        return needed > current ? { ...n, style: { ...n.style, height: needed } } : n;
      });

      return [
        ...withLane,
        {
          id: 'placeholder-preview',
          type: 'placeholder',
          position: { x: placeholderX, y: placeholderY },
          data: {},
          style: { width: NODE_WIDTH, height: NODE_HEIGHT },
          draggable: false,
          selectable: false,
          focusable: false,
          zIndex: 5,
        } as Node,
      ];
    });
  }, [dragDropMode, plan, setNodes, courseCountInSem]);

  const handleNodeDragStop = useCallback((_: unknown, node: Node) => {
    if (!dragDropMode || node.type !== 'course' || !onCourseDrop || !plan) return;
    const info = draggingInfo.current;
    draggingInfo.current = null;
    currentHoverSem.current = null;

    const maxSem = plan.semesters.length;
    const rawSem = Math.round((node.position.x - NODE_X_OFFSET) / COL_WIDTH) + 1;
    const isValid = rawSem >= 1 && rawSem <= maxSem;

    setNodes((prev) => {
      const cleaned = prev.filter((n) => n.id !== 'ghost-origin' && n.id !== 'placeholder-preview');
      if (!isValid && info) {
        return cleaned.map((n) =>
          n.id === node.id ? { ...n, position: info.originalPos } : n,
        );
      }
      return cleaned;
    });

    if (isValid) onCourseDrop(node.id, rawSem);
  }, [dragDropMode, onCourseDrop, plan, setNodes]);

  useEffect(() => {
    setNodes([...laneNodes, ...headerNodes, ...(courseNodes as Node[])]);
  }, [courseNodes, headerNodes, laneNodes, setNodes]);

  useEffect(() => {
    setEdges(courseEdges);
  }, [courseEdges, setEdges]);

  // Fit the full workspace once nodes are measured on first load
  useEffect(() => {
    if (nodesInitialized && !initialFitDone.current) {
      initialFitDone.current = true;
      fitView({ padding: 0.06, duration: 400 });
    }
  }, [nodesInitialized, fitView]);

  // Re-fit when plan mode is toggled
  useEffect(() => {
    if (showPlan !== prevShowPlan.current) {
      prevShowPlan.current = showPlan;
      setTimeout(() => fitView({ padding: 0.06, duration: 400 }), 80);
    }
  }, [showPlan, fitView]);

  return (
    <div className={markMode ? 'graph-container graph-container--mark-mode' : 'graph-container'} style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edgeState}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onPaneClick={() => onSelectCourse(null)}
        onNodeClick={handleNodeClick}
        onNodeDragStart={handleNodeDragStart}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={handleNodeDragStop}
        nodesConnectable={false}
        translateExtent={translateExtent}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{ type: 'smoothstep' }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#334155" />
        <Controls
          style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
        />
        {showMiniMap && (
          <MiniMap
            nodeColor={(node) => {
              if (node.id.startsWith('lane-')) return 'transparent';
              if (node.id.startsWith('header-')) return '#1e293b';
              const d = node.data as Partial<CourseNodeData>;
              if (d.course) {
                if (d.taken) return '#14532d';
                if (d.current) return '#1c3a6e';
                return AREA_META[d.course.area].bg;
              }
              return '#475569';
            }}
            style={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 8,
            }}
            maskColor="rgba(0,0,0,0.5)"
          />
        )}
      </ReactFlow>
    </div>
  );
}

export default function StudyPlanGraph(props: GraphProps) {
  return (
    <ReactFlowProvider>
      <GraphInner {...props} />
    </ReactFlowProvider>
  );
}
