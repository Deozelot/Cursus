import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import type { Node, Edge, NodeTypes } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import CourseNode from './CourseNode';
import { buildGraph, COL_WIDTH } from '../utils/graph';
import { courses as allCourses } from '../data/courses';
import type { AreaType, CourseNodeData } from '../types';
import { AREA_META } from '../types';
import type { ScheduledSemester } from '../utils/scheduler';
import { buildPlannedSemesterMap } from '../utils/scheduler';

const nodeTypes: NodeTypes = { course: CourseNode as NodeTypes[string] };

// ── Semester header node builders ─────────────────────────────────────────────

const ORIG_SEMESTER_CREDITS = [15, 18, 18, 18, 17, 18, 16, 14];

function makeHeaderNode(
  id: string,
  x: number,
  label: string,
  sub: string,
): Node {
  return {
    id,
    type: 'default',
    position: { x: x - 10, y: 4 },
    data: { label: `${label}\n${sub}` },
    style: {
      background: '#1e293b',
      border: '1px solid #334155',
      borderRadius: 6,
      color: '#94a3b8',
      fontSize: 11,
      fontWeight: 600,
      padding: '4px 10px',
      pointerEvents: 'none',
      width: 190,
      textAlign: 'center',
      whiteSpace: 'pre-wrap',
      lineHeight: 1.4,
    },
    selectable: false,
    draggable: false,
  };
}

function buildHeaderNodes(
  plan: ScheduledSemester[] | null,
  takenCount: number,
): Node[] {
  if (plan) {
    const headers: Node[] = [];

    if (takenCount > 0) {
      headers.push(
        makeHeaderNode(
          'header-tomadas',
          -COL_WIDTH,
          '✓ Tomadas',
          `${takenCount} materia${takenCount > 1 ? 's' : ''}`,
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
        ),
      );
    }

    return headers;
  }

  // Default: original study-plan semesters
  return Array.from({ length: 8 }, (_, i) =>
    makeHeaderNode(
      `header-orig-${i + 1}`,
      i * COL_WIDTH,
      `Semestre ${i + 1}`,
      `${ORIG_SEMESTER_CREDITS[i]} cr`,
    ),
  );
}

// ── Graph inner component ─────────────────────────────────────────────────────

interface GraphProps {
  selectedId: string | null;
  ancestors: Set<string>;
  descendants: Set<string>;
  hiddenAreas: Set<AreaType>;
  takenIds: Set<string>;
  markMode: boolean;
  plan: ScheduledSemester[] | null;
  onSelectCourse: (id: string | null) => void;
}

function GraphInner({
  selectedId,
  ancestors,
  descendants,
  hiddenAreas,
  takenIds,
  markMode,
  plan,
  onSelectCourse,
}: GraphProps) {
  const { fitView } = useReactFlow();
  const initialized = useRef(false);
  const prevShowPlan = useRef(false);

  const handleSelect = useCallback(
    (id: string) => onSelectCourse(selectedId === id ? null : id),
    [selectedId, onSelectCourse],
  );

  const plannedSemesterMap = useMemo(
    () => (plan ? buildPlannedSemesterMap(plan) : null),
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
        markMode,
        plannedSemesterMap,
        showPlan,
        handleSelect,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedId, ancestors, descendants, hiddenAreas, takenIds, markMode, plannedSemesterMap, showPlan, handleSelect],
  );

  const headerNodes = useMemo(
    () => buildHeaderNodes(plan, takenIds.size),
    [plan, takenIds.size],
  );

  const allNodes = useMemo(
    () => [...headerNodes, ...(courseNodes as Node[])],
    [headerNodes, courseNodes],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(allNodes);
  const [edgeState, setEdges, onEdgesChange] = useEdgesState<Edge>(courseEdges);

  // Sync nodes/edges when derived state changes
  useEffect(() => {
    setNodes([...headerNodes, ...(courseNodes as Node[])]);
  }, [courseNodes, headerNodes, setNodes]);

  useEffect(() => {
    setEdges(courseEdges);
  }, [courseEdges, setEdges]);

  // Fit view when plan mode is toggled on/off
  useEffect(() => {
    if (showPlan !== prevShowPlan.current) {
      prevShowPlan.current = showPlan;
      setTimeout(() => fitView({ padding: 0.06, duration: 400 }), 80);
    }
  }, [showPlan, fitView]);

  // Initial fit-view
  const refCallback = useCallback(
    (el: HTMLDivElement | null) => {
      if (el && !initialized.current) {
        initialized.current = true;
        setTimeout(() => fitView({ padding: 0.06, duration: 400 }), 150);
      }
    },
    [fitView],
  );

  return (
    <div ref={refCallback} style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edgeState}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onPaneClick={() => onSelectCourse(null)}
        fitView
        fitViewOptions={{ padding: 0.06 }}
        minZoom={0.04}
        maxZoom={2}
        defaultEdgeOptions={{ type: 'smoothstep' }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#334155" />
        <Controls
          style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
        />
        <MiniMap
          nodeColor={(node) => {
            if (node.id.startsWith('header-')) return '#1e293b';
            const d = node.data as Partial<CourseNodeData>;
            if (d.course) {
              if (d.taken) return '#14532d';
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
