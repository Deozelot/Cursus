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

// Cast is needed because React Flow's NodeTypes only accepts Node<Record<string,unknown>>,
// but our data is a subtype of that constraint.
const nodeTypes: NodeTypes = { course: CourseNode as NodeTypes[string] };

// Semester header labels rendered as non-interactive default nodes
const SEMESTER_CREDITS = [15, 18, 18, 18, 17, 18, 16, 14];
const SEMESTER_COUNT = 8;

function buildSemesterHeaderNodes(): Node[] {
  return Array.from({ length: SEMESTER_COUNT }, (_, i) => ({
    id: `sem-header-${i + 1}`,
    type: 'default',
    position: { x: i * COL_WIDTH - 10, y: 0 },
    data: { label: `Semestre ${i + 1}  ·  ${SEMESTER_CREDITS[i]} cr` },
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
    },
    selectable: false,
    draggable: false,
  }));
}

interface GraphProps {
  selectedId: string | null;
  ancestors: Set<string>;
  descendants: Set<string>;
  hiddenAreas: Set<AreaType>;
  onSelectCourse: (id: string | null) => void;
}

function GraphInner({
  selectedId,
  ancestors,
  descendants,
  hiddenAreas,
  onSelectCourse,
}: GraphProps) {
  const { fitView } = useReactFlow();
  const initialized = useRef(false);

  const handleSelect = useCallback(
    (id: string) => {
      onSelectCourse(selectedId === id ? null : id);
    },
    [selectedId, onSelectCourse],
  );

  const { nodes: courseNodes, edges: courseEdges } = useMemo(
    () =>
      buildGraph(allCourses, selectedId, ancestors, descendants, hiddenAreas, handleSelect),
    [selectedId, ancestors, descendants, hiddenAreas, handleSelect],
  );

  const headerNodes = useMemo(() => buildSemesterHeaderNodes(), []);

  const allNodes = useMemo(
    () => [...headerNodes, ...(courseNodes as Node[])],
    [headerNodes, courseNodes],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(allNodes);
  const [edgeState, setEdges, onEdgesChange] = useEdgesState<Edge>(courseEdges);

  // Sync nodes + edges whenever selection, filters, or visible courses change
  useEffect(() => {
    setNodes([...headerNodes, ...(courseNodes as Node[])]);
  }, [courseNodes, headerNodes, setNodes]);

  useEffect(() => {
    setEdges(courseEdges);
  }, [courseEdges, setEdges]);

  // Fit view on first render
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
            if (node.id.startsWith('sem-header')) return '#1e293b';
            const d = node.data as Partial<CourseNodeData>;
            if (d.course) return AREA_META[d.course.area].bg;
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
