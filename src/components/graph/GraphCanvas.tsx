import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useNodesInitialized,
  BackgroundVariant,
  useReactFlow,
} from '@xyflow/react';
import type { Edge, Node, NodeTypes } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import CourseNode from './CourseNode';
import { useCurriculum } from '../../context/CurriculumContext';
import type { AreaType, CourseNodeData } from '../../types';
import type { PlanResult } from '../../utils/scheduler';
import { buildPlannedSemesterMap } from '../../utils/scheduler';
import { buildGraph, COL_WIDTH, HEADER_Y, NODE_HEIGHT, NODE_X_OFFSET, ROW_HEIGHT } from '../../utils/graphLayout';
import {
  buildHeaderNodes,
  buildLaneNodes,
  buildTranslateExtent,
  createGraphNodeTypes,
  makeGhostNode,
  makePlaceholderNode,
} from './GraphDecorations';

export interface GraphProps {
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
  /** Taken courses completed with a new-plan course → that course's code. */
  satisfiedViaCodes: Map<string, string>;
  onCourseDrop?: (courseId: string, targetSemester: number) => void;
  showMiniMap?: boolean;
}

const nodeTypes: NodeTypes = createGraphNodeTypes(CourseNode as NodeTypes[string]);

const SHORTCUTS = [
  { key: 'F', label: 'Ajustar vista' },
  { key: '+  /  =', label: 'Acercar' },
  { key: '−', label: 'Alejar' },
  { key: '0', label: 'Restablecer vista' },
  { key: 'Esc', label: 'Deseleccionar / cerrar' },
  { key: '?', label: 'Mostrar / ocultar atajos' },
];

export default function StudyPlanGraphCanvas({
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
  satisfiedViaCodes,
  onCourseDrop,
  showMiniMap = true,
}: GraphProps) {
  const { courses: allCourses } = useCurriculum();
  const { fitView, zoomIn, zoomOut, setViewport } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const initialFitDone = useRef(false);
  const prevShowPlan = useRef(false);
  const draggingInfo = useRef<{ id: string; originalPos: { x: number; y: number } } | null>(null);
  const currentHoverSem = useRef<number | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);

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
        satisfiedViaCodes,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allCourses, selectedId, ancestors, descendants, hiddenAreas, takenIds, currentIds, markMode, plannedSemesterMap, showPlan, hideTaken, searchMatchIds, handleSelect, violatingIds, dragDropMode, satisfiedViaCodes],
  );

  const headerNodes = useMemo(
    () => buildHeaderNodes(plan?.semesters ?? null, takenIds.size, currentIds.size, markMode, allCourses),
    [plan, takenIds.size, currentIds.size, markMode, allCourses],
  );

  const laneNodes = useMemo(
    () => buildLaneNodes(plan?.semesters ?? null, takenIds.size, currentIds.size, hideTaken, allCourses),
    [plan, takenIds.size, currentIds.size, hideTaken, allCourses],
  );

  const allNodes = useMemo(
    () => [...laneNodes, ...headerNodes, ...(courseNodes as Node[])],
    [laneNodes, headerNodes, courseNodes],
  );

  const translateExtent = useMemo(
    () => buildTranslateExtent(plan?.semesters ?? null, takenIds.size, currentIds.size, hideTaken, allCourses),
    [plan, takenIds.size, currentIds.size, hideTaken, allCourses],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(allNodes);
  const [edgeState, setEdges, onEdgesChange] = useEdgesState<Edge>(courseEdges);

  const courseCountInSem = useCallback(
    (semNumber: number, excludeId: string): number => {
      if (!plan) return 0;
      const semester = plan.semesters.find((entry) => entry.semester === semNumber);
      return semester ? semester.courses.filter((course) => course.id !== excludeId).length : 0;
    },
    [plan],
  );

  const handleNodeClick = useCallback(
    (_: unknown, node: Node) => {
      if (markMode && node.id.startsWith('header-') && node.id !== 'header-tomadas') {
        onHeaderSemesterClick(node.id);
      }
    },
    [markMode, onHeaderSemesterClick],
  );

  const handleNodeDragStart = useCallback(
    (_: unknown, node: Node) => {
      if (!dragDropMode || node.type !== 'course') return;
      draggingInfo.current = { id: node.id, originalPos: { x: node.position.x, y: node.position.y } };
      currentHoverSem.current = null;
      setNodes((prev) => [...prev, makeGhostNode(node.position)]);
    },
    [dragDropMode, setNodes],
  );

  const handleNodeDrag = useCallback(
    (_: unknown, node: Node) => {
      if (!dragDropMode || !draggingInfo.current || !plan) return;
      const maxSem = plan.semesters.length;
      const rawSem = Math.round((node.position.x - NODE_X_OFFSET) / COL_WIDTH) + 1;
      const hoverSem = rawSem >= 1 && rawSem <= maxSem ? rawSem : null;

      if (hoverSem === currentHoverSem.current) return;
      currentHoverSem.current = hoverSem;

      setNodes((prev) => {
        const base = prev.filter((entry) => entry.id !== 'placeholder-preview');
        if (hoverSem === null) return base;

        const insertIdx = courseCountInSem(hoverSem, draggingInfo.current!.id);
        const placeholderX = (hoverSem - 1) * COL_WIDTH + NODE_X_OFFSET;
        const placeholderY = HEADER_Y + insertIdx * ROW_HEIGHT;

        const withLane = base.map((entry) => {
          if (entry.id !== `lane-plan-${hoverSem}`) return entry;
          const needed = HEADER_Y + insertIdx * ROW_HEIGHT + NODE_HEIGHT + 40;
          const current = (entry.style?.height as number) ?? 0;
          return needed > current ? { ...entry, style: { ...entry.style, height: needed } } : entry;
        });

        return [...withLane, makePlaceholderNode({ x: placeholderX, y: placeholderY })];
      });
    },
    [dragDropMode, plan, setNodes, courseCountInSem],
  );

  const handleNodeDragStop = useCallback(
    (_: unknown, node: Node) => {
      if (!dragDropMode || node.type !== 'course' || !onCourseDrop || !plan) return;
      const info = draggingInfo.current;
      draggingInfo.current = null;
      currentHoverSem.current = null;

      const maxSem = plan.semesters.length;
      const rawSem = Math.round((node.position.x - NODE_X_OFFSET) / COL_WIDTH) + 1;
      const isValid = rawSem >= 1 && rawSem <= maxSem;

      setNodes((prev) => {
        const cleaned = prev.filter((entry) => entry.id !== 'ghost-origin' && entry.id !== 'placeholder-preview');
        if (!isValid && info) {
          return cleaned.map((entry) => (entry.id === node.id ? { ...entry, position: info.originalPos } : entry));
        }
        return cleaned;
      });

      if (isValid) onCourseDrop(node.id, rawSem);
    },
    [dragDropMode, onCourseDrop, plan, setNodes],
  );

  useEffect(() => {
    setNodes(allNodes);
  }, [allNodes, setNodes]);

  useEffect(() => {
    setEdges(courseEdges);
  }, [courseEdges, setEdges]);

  useEffect(() => {
    if (nodesInitialized && !initialFitDone.current) {
      initialFitDone.current = true;
      fitView({ padding: 0.06, duration: 400 });
    }
  }, [nodesInitialized, fitView]);

  useEffect(() => {
    if (showPlan !== prevShowPlan.current) {
      prevShowPlan.current = showPlan;
      setTimeout(() => fitView({ padding: 0.06, duration: 400 }), 80);
    }
  }, [showPlan, fitView]);

  // Keyboard shortcuts — skip when focus is in an input/textarea
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable) return;

      switch (e.key) {
        case 'f':
        case 'F':
          e.preventDefault();
          fitView({ padding: 0.06, duration: 400 });
          break;
        case '+':
        case '=':
          e.preventDefault();
          zoomIn({ duration: 200 });
          break;
        case '-':
          e.preventDefault();
          zoomOut({ duration: 200 });
          break;
        case '0':
          e.preventDefault();
          fitView({ padding: 0.06, duration: 400 });
          setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 200 });
          break;
        case '?':
          e.preventDefault();
          setShowShortcuts((v) => !v);
          break;
        case 'Escape':
          if (showShortcuts) {
            e.preventDefault();
            setShowShortcuts(false);
          }
          break;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fitView, zoomIn, zoomOut, setViewport, showShortcuts]);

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
        fitViewOptions={{ padding: 0.1, duration: 300 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{ type: 'smoothstep' }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgba(133, 174, 229, 0.22)" />
        <Controls style={{ background: 'rgba(12, 28, 53, 0.9)', border: '1px solid var(--border-main)', borderRadius: 10 }} />
        {showMiniMap && (
          <MiniMap
            nodeColor={(node) => {
              if (node.id.startsWith('lane-')) return 'transparent';
              if (node.id.startsWith('header-')) return '#1e293b';
              const d = node.data as Partial<CourseNodeData>;
              if (!d.course) return '#475569';
              if (d.taken) return '#22c55e';
              if (d.current) return '#3b82f6';
              if (d.highlight === 'selected') return '#f59e0b';
              if (d.highlight) return '#60a5fa';
              return '#475569';
            }}
            style={{
              background: 'rgba(7, 20, 39, 0.9)',
              border: '1px solid var(--border-main)',
              borderRadius: 10,
            }}
            maskColor="rgba(0,0,0,0.5)"
          />
        )}
      </ReactFlow>

      {/* ── Keyboard shortcuts overlay ── */}
      {showShortcuts && (
        <div
          role="dialog"
          aria-label="Atajos de teclado"
          onClick={() => setShowShortcuts(false)}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(4, 11, 24, 0.62)',
            backdropFilter: 'blur(4px)',
            zIndex: 200,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'rgba(9, 23, 48, 0.97)',
              border: '1px solid var(--border-strong)',
              borderRadius: 14,
              padding: '20px 24px',
              minWidth: 260,
              boxShadow: '0 24px 56px rgba(0,0,0,0.56)',
            }}
          >
            <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
              Atajos de teclado
            </p>
            {SHORTCUTS.map(({ key, label }) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 24 }}>
                <span style={{ fontSize: 13, color: 'var(--text-soft)' }}>{label}</span>
                <kbd style={{
                  background: 'rgba(146,188,255,0.12)',
                  border: '1px solid rgba(146,188,255,0.3)',
                  borderRadius: 6,
                  padding: '2px 8px',
                  fontSize: 12,
                  fontFamily: 'monospace',
                  color: 'var(--text-main)',
                  whiteSpace: 'nowrap',
                }}>
                  {key}
                </kbd>
              </div>
            ))}
            <p style={{ margin: '14px 0 0', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
              Clic fuera o Esc para cerrar
            </p>
          </div>
        </div>
      )}

      {/* ── Shortcuts hint (bottom-right, always visible) ── */}
      <button
        onClick={() => setShowShortcuts((v) => !v)}
        aria-label="Ver atajos de teclado"
        title="Ver atajos de teclado (?)"
        style={{
          position: 'absolute',
          bottom: showMiniMap ? 154 : 12,
          right: 12,
          width: 28,
          height: 28,
          background: 'rgba(12, 28, 53, 0.9)',
          border: '1px solid var(--border-main)',
          borderRadius: 8,
          color: 'var(--text-muted)',
          fontSize: 13,
          fontWeight: 700,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10,
          transition: 'color 0.15s, border-color 0.15s',
        }}
      >
        ?
      </button>
    </div>
  );
}
