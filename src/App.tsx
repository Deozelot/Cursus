import { useState, useCallback, useMemo, useEffect } from 'react';
import StudyPlanGraph from './components/StudyPlanGraph';
import { useWindowWidth } from './hooks/useWindowWidth';
import { courses as allCourses } from './data/courses';
import { getAncestors, getDescendants } from './utils/graph';
import { generatePlan } from './utils/scheduler';
import type { PlanResult, ScheduledSemester } from './utils/scheduler';
import { AREA_META, AREA_ORDER } from './types';
import type { AreaType, Course } from './types';
import { exportPlanToPdf } from './utils/pdfExport';

function computeViolations(
  semesters: ScheduledSemester[],
  takenIds: Set<string>,
  currentIds: Set<string>,
): Set<string> {
  const semesterOf = new Map<string, number>();
  for (const sem of semesters) {
    for (const course of sem.courses) {
      semesterOf.set(course.id, sem.semester);
    }
  }
  const violations = new Set<string>();
  for (const sem of semesters) {
    for (const course of sem.courses) {
      const s = sem.semester;
      for (const prereqId of course.prerequisites) {
        if (takenIds.has(prereqId) || currentIds.has(prereqId)) continue;
        const prereqSem = semesterOf.get(prereqId);
        if (prereqSem === undefined || prereqSem >= s) {
          violations.add(course.id);
          break;
        }
      }
    }
  }
  return violations;
}

function computeViolations(
  semesters: ScheduledSemester[],
  takenIds: Set<string>,
  currentIds: Set<string>,
): Set<string> {
  const semesterOf = new Map<string, number>();
  for (const sem of semesters) {
    for (const course of sem.courses) {
      semesterOf.set(course.id, sem.semester);
    }
  }
  const violations = new Set<string>();
  for (const sem of semesters) {
    for (const course of sem.courses) {
      const s = sem.semester;
      for (const prereqId of course.prerequisites) {
        if (takenIds.has(prereqId) || currentIds.has(prereqId)) continue;
        const prereqSem = semesterOf.get(prereqId);
        if (prereqSem === undefined || prereqSem >= s) {
          violations.add(course.id);
          break;
        }
      }
    }
  }
  return violations;
}

export default function App() {
  // ── Core UI state ──────────────────────────────────────────────────────────
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hiddenAreas, setHiddenAreas] = useState<Set<AreaType>>(() => {
    try {
      const raw = localStorage.getItem('cursus:hiddenAreas');
      if (raw) return new Set((JSON.parse(raw) as string[]).filter((a): a is AreaType => a in AREA_META));
    } catch { /* ignore corrupt data */ }
    return new Set<AreaType>();
  });

  // ── Taken-courses + plan state ─────────────────────────────────────────────
  type MarkModeType = 'none' | 'taken' | 'current';
  const [markMode, setMarkMode] = useState<MarkModeType>('none');
  const [takenIds, setTakenIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('cursus:takenIds');
      if (raw) {
        const courseIds = new Set(allCourses.map((c) => c.id));
        return new Set((JSON.parse(raw) as string[]).filter((id) => courseIds.has(id)));
      }
    } catch { /* ignore corrupt data */ }
    return new Set<string>();
  });
  const [currentIds, setCurrentIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('cursus:currentIds');
      if (raw) {
        const courseIds = new Set(allCourses.map((c) => c.id));
        return new Set((JSON.parse(raw) as string[]).filter((id) => courseIds.has(id)));
      }
    } catch { /* ignore corrupt data */ }
    return new Set<string>();
  });
  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [hideTaken, setHideTaken] = useState(false);
  const [maxCredits, setMaxCredits] = useState<number>(() => {
    try {
      const n = parseInt(localStorage.getItem('cursus:maxCredits') ?? '', 10);
      if (!isNaN(n) && n >= 1 && n <= 99) return n;
    } catch { /* ignore corrupt data */ }
    return 20;
  });
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [dragDropMode, setDragDropMode] = useState(false);
  const [customSemesters, setCustomSemesters] = useState<ScheduledSemester[] | null>(null);

  // ── Responsive breakpoints ─────────────────────────────────────────────────
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 640;
  const isTablet = windowWidth < 1024;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isMobile) setSidebarOpen(false);
  }, [isMobile]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const selectedCourse = useMemo(
    () => (markMode === 'none' ? (allCourses.find((c) => c.id === selectedId) ?? null) : null),
    [selectedId, markMode],
  );

  const ancestors = useMemo(
    () => (selectedId && markMode === 'none' ? getAncestors(selectedId, allCourses) : new Set<string>()),
    [selectedId, markMode],
  );

  const descendants = useMemo(
    () =>
      selectedId && markMode === 'none' ? getDescendants(selectedId, allCourses) : new Set<string>(),
    [selectedId, markMode],
  );

  const courseMap = useMemo(() => new Map(allCourses.map((c) => [c.id, c])), []);

  const displayPlan = useMemo(() => {
    if (!plan) return null;
    if (customSemesters) return { ...plan, semesters: customSemesters };
    return plan;
  }, [plan, customSemesters]);

  const violatingIds = useMemo(() => {
    if (!customSemesters || !dragDropMode) return new Set<string>();
    return computeViolations(customSemesters, takenIds, currentIds);
  }, [customSemesters, dragDropMode, takenIds, currentIds]);

  // ── Event handlers ─────────────────────────────────────────────────────────

  /** Called by every node click — behaviour depends on current mode. */
  const handleSelectCourse = useCallback(
    (id: string | null) => {
      if (id === null) {
        setSelectedId(null);
        return;
      }
      if (markMode === 'taken') {
        setTakenIds((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else {
            next.add(id);
            // Remove from current if also marking as taken
            setCurrentIds((c) => { const cn = new Set(c); cn.delete(id); return cn; });
          }
          return next;
        });
        setPlan(null);
        setHideTaken(false);
      } else if (markMode === 'current') {
        // Only mark courses that aren't already taken
        setCurrentIds((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else if (!takenIds.has(id)) next.add(id);
          return next;
        });
        setPlan(null);
        setHideTaken(false);
      } else {
        setSelectedId((prev) => (prev === id ? null : id));
        if (isMobile) setSidebarOpen(false);
      }
    },
    [markMode, takenIds, isMobile],
  );

  const toggleArea = useCallback((area: AreaType) => {
    setHiddenAreas((prev) => {
      const next = new Set(prev);
      if (next.has(area)) next.delete(area);
      else next.add(area);
      return next;
    });
  }, []);

  const toggleMarkTaken = useCallback(() => {
    setMarkMode((v) => (v === 'taken' ? 'none' : 'taken'));
    setSelectedId(null);
  }, []);

  const toggleMarkCurrent = useCallback(() => {
    setMarkMode((v) => (v === 'current' ? 'none' : 'current'));
    setSelectedId(null);
  }, []);

  const handleGeneratePlan = useCallback(() => {
    setCopyStatus('idle');
    const generated = generatePlan(allCourses, takenIds, currentIds, maxCredits);
    setPlan(generated);
    setCustomSemesters(generated.semesters);
    setDragDropMode(false);
    setMarkMode('none');
    setSelectedId(null);
    setSearchQuery('');
    setHideTaken(true);
  }, [takenIds, currentIds, maxCredits]);

  const handleReset = useCallback(() => {
    setTakenIds(new Set());
    setCurrentIds(new Set());
    setPlan(null);
    setCustomSemesters(null);
    setDragDropMode(false);
    setMarkMode('none');
    setSelectedId(null);
    setHideTaken(false);
    setCopyStatus('idle');
  }, []);

  const handleCopyPlan = useCallback(async () => {
    if (!displayPlan) return;
    const text = displayPlan.semesters
      .map((sem) => `Semestre ${sem.semester} (${sem.totalCredits} cr): ${sem.courses.map((c) => c.code).join(', ')}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
    setTimeout(() => setCopyStatus('idle'), 2000);
  }, [displayPlan]);

  const handleExportPdf = useCallback(() => {
    if (!displayPlan) return;
    exportPlanToPdf(displayPlan, maxCredits);
  }, [displayPlan, maxCredits]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (searchQuery) {
          setSearchQuery('');
        } else if (markMode !== 'none') {
          setMarkMode('none');
          setSelectedId(null);
        } else if (selectedId) {
          setSelectedId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [markMode, selectedId, searchQuery]);

  useEffect(() => { localStorage.setItem('cursus:takenIds', JSON.stringify([...takenIds])); }, [takenIds]);
  useEffect(() => { localStorage.setItem('cursus:currentIds', JSON.stringify([...currentIds])); }, [currentIds]);
  useEffect(() => { localStorage.setItem('cursus:hiddenAreas', JSON.stringify([...hiddenAreas])); }, [hiddenAreas]);
  useEffect(() => { localStorage.setItem('cursus:maxCredits', String(maxCredits)); }, [maxCredits]);

  const handleCourseDrop = useCallback((courseId: string, targetSem: number) => {
    const course = allCourses.find((c) => c.id === courseId);
    if (!course) return;
    // If it was a current-semester course, pull it out of that column so it
    // lands in the plan semester instead of snapping back to "En curso".
    setCurrentIds((prev) => {
      if (!prev.has(courseId)) return prev;
      const next = new Set(prev);
      next.delete(courseId);
      return next;
    });
    setCustomSemesters((prev) => {
      if (!prev) return prev;
      const updated = prev.map((sem) => {
        const filtered = sem.courses.filter((c) => c.id !== courseId);
        return { ...sem, courses: filtered, totalCredits: filtered.reduce((s, c) => s + c.credits, 0) };
      });
      const targetIdx = updated.findIndex((s) => s.semester === targetSem);
      if (targetIdx === -1) return prev;
      const newCourses = [...updated[targetIdx].courses, course];
      updated[targetIdx] = { ...updated[targetIdx], courses: newCourses, totalCredits: newCourses.reduce((s, c) => s + c.credits, 0) };
      return updated;
    });
  }, []);

  const handleEnterDragDrop = useCallback(() => {
    setDragDropMode(true);
    setMarkMode('none');
    setSelectedId(null);
  }, []);

  const handleExitDragDrop = useCallback(() => {
    setDragDropMode(false);
  }, []);

  const toggleHideTaken = useCallback(() => {
    setHideTaken((v) => {
      if (!v && selectedId && takenIds.has(selectedId)) setSelectedId(null);
      return !v;
    });
  }, [selectedId, takenIds]);

  const toggleSection = useCallback((id: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const currentStats = useMemo(() => {
    const current = allCourses.filter((c) => currentIds.has(c.id));
    return {
      count: current.length,
      credits: current.reduce((s, c) => s + c.credits, 0),
    };
  }, [currentIds]);

  const handleHeaderSemesterClick = useCallback(
    (headerId: string) => {
      if (markMode === 'none') return;
      let semCourses: typeof allCourses;
      if (headerId.startsWith('header-orig-')) {
        const sem = parseInt(headerId.replace('header-orig-', ''));
        semCourses = allCourses.filter((c) => c.semester === sem);
      } else if (headerId.startsWith('header-plan-')) {
        const planSem = parseInt(headerId.replace('header-plan-', ''));
        const semesterEntry = plan?.semesters.find((s) => s.semester === planSem);
        semCourses = semesterEntry ? semesterEntry.courses : [];
      } else {
        return;
      }
      if (markMode === 'taken') {
        setTakenIds((prev) => {
          const next = new Set(prev);
          const allTaken = semCourses.every((c) => next.has(c.id));
          for (const c of semCourses) {
            if (allTaken) next.delete(c.id);
            else next.add(c.id);
          }
          return next;
        });
      } else if (markMode === 'current') {
        setCurrentIds((prev) => {
          const next = new Set(prev);
          const eligible = semCourses.filter((c) => !takenIds.has(c.id));
          const allCurrent = eligible.every((c) => next.has(c.id));
          for (const c of eligible) {
            if (allCurrent) next.delete(c.id);
            else next.add(c.id);
          }
          return next;
        });
      }
      setPlan(null);
      setHideTaken(false);
    },
    [markMode, plan, takenIds],
  );

  // ── Plan summary stats ─────────────────────────────────────────────────────
  const planStats = useMemo(() => {
    if (!displayPlan) return null;
    const totalCr = displayPlan.semesters.reduce((s, sem) => s + sem.totalCredits, 0);
    const remaining = allCourses.filter((c) => !takenIds.has(c.id)).length;
    return { semesters: displayPlan.semesters.length, totalCr, remaining };
  }, [displayPlan, takenIds]);

  const scheduleWarning = useMemo((): string | null => {
    if (!displayPlan || displayPlan.unscheduled.length === 0) return null;
    const count = displayPlan.unscheduled.length;
    return `${count} materia${count > 1 ? 's' : ''} no pudo${count > 1 ? 'n' : ''} programarse (ciclo de prereqs): ${displayPlan.unscheduled.map((c) => c.code).join(', ')}`;
  }, [displayPlan]);

  const searchMatchIds = useMemo((): Set<string> | null => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      allCourses.filter((c) =>
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q),
      ).map((c) => c.id),
    );
  }, [searchQuery]);

  const takenStats = useMemo(() => {
    const taken = allCourses.filter((c) => takenIds.has(c.id));
    return {
      count: taken.length,
      credits: taken.reduce((s, c) => s + c.credits, 0),
    };
  }, [takenIds]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100vw',
        height: '100vh',
        background: '#0f172a',
        fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
        color: '#e2e8f0',
      }}
    >
      {/* ── Top header ─────────────────────────────────────────────────────── */}
      <header
        className={markMode !== 'none' ? 'app-header app-header--mark-mode' : 'app-header'}
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '8px 16px',
          background: '#1e293b',
          borderBottom: '1px solid #334155',
          flexShrink: 0,
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        {/* Hamburger (mobile only) */}
        {isMobile && (
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={sidebarOpen}
            className="header-btn"
            style={{
              background: 'none', border: '1px solid #334155', borderRadius: 6,
              color: '#e2e8f0', cursor: 'pointer', padding: '5px 8px',
              fontSize: 16, lineHeight: 1, flexShrink: 0,
            }}
          >
            {sidebarOpen ? '✕' : '☰'}
          </button>
        )}

        {/* Title */}
        <div style={{ flexShrink: 0 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#f1f5f9', lineHeight: 1.2 }}>
            Cursus
          </h1>
          <p style={{ margin: '1px 0 0', fontSize: 16, color: '#94a3b8' }}>
            Ing. de Sistemas y Computación · Uniandes · 2026-20
          </p>
        </div>

        <div style={{ flex: 1 }} />

        {/* Hint (shown only when no special mode active) */}
        {markMode === 'none' && !plan && !dragDropMode && !isMobile && (
          <p style={{ margin: 0, fontSize: 16, color: '#cbd5e1', flexShrink: 0 }}>
            Clic en nodo → muestra{' '}
            <span style={{ color: '#60a5fa' }}>prereqs</span> /{' '}
            <span style={{ color: '#f87171' }}>dependientes</span>
          </p>
        )}

        {/* Mark-mode hints */}
        {markMode === 'taken' && !isMobile && (
          <p style={{ margin: 0, fontSize: 16, color: '#fbbf24', flexShrink: 0 }}>
            ✎ Haz clic en los cursos que ya tomaste
          </p>
        )}
        {markMode === 'current' && !isMobile && (
          <p style={{ margin: 0, fontSize: 16, color: '#60a5fa', flexShrink: 0 }}>
            ► Haz clic en los cursos que estás tomando ahora
          </p>
        )}

        {/* Drag-drop mode hint */}
        {dragDropMode && !isMobile && (
          <p style={{ margin: 0, fontSize: 16, color: '#a78bfa', flexShrink: 0 }}>
            ✦ Arrastra materias entre semestres para reorganizar
            {violatingIds.size > 0 && (
              <span style={{ color: '#fb923c' }}>{' '}· ⚠ {violatingIds.size} con prereq inválido</span>
            )}
          </p>
        )}

        {/* Plan hint */}
        {displayPlan && !dragDropMode && !isMobile && (
          <p style={{ margin: 0, fontSize: 16, color: scheduleWarning ? '#fb923c' : '#34d399', flexShrink: 0 }}>
            {scheduleWarning
              ? `⚠ Plan parcial — ${displayPlan.unscheduled.length} materia${displayPlan.unscheduled.length > 1 ? 's' : ''} sin programar`
              : `✓ Plan generado — ${planStats!.semesters} sem · ${planStats!.totalCr} cr restantes`}
          </p>
        )}

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap', alignItems: 'center' }}>
          <HeaderBtn
            onClick={toggleMarkTaken}
            active={markMode === 'taken'}
            color="#fbbf24"
            title={
              markMode === 'taken'
                ? `Marcando tomadas (${takenIds.size})`
                : takenIds.size > 0
                ? `Tomadas: ${takenIds.size} (clic para editar)`
                : 'Marcar materias tomadas'
            }
          >
            ✓ {markMode === 'taken' ? 'Salir' : `Tomadas${takenIds.size > 0 ? ` (${takenIds.size})` : ''}`}
          </HeaderBtn>

          <HeaderBtn
            onClick={toggleMarkCurrent}
            active={markMode === 'current'}
            color="#60a5fa"
            title={
              markMode === 'current'
                ? `Marcando en curso (${currentIds.size})`
                : currentIds.size > 0
                ? `En curso: ${currentIds.size} (clic para editar)`
                : 'Marcar materias del semestre actual'
            }
          >
            ► {markMode === 'current' ? 'Salir' : `En curso${currentIds.size > 0 ? ` (${currentIds.size})` : ''}`}
          </HeaderBtn>

          {takenIds.size > 0 && (
            <button
              onClick={toggleHideTaken}
              role="switch"
              aria-checked={hideTaken}
              aria-label={hideTaken ? 'Mostrar materias tomadas en el grafo' : 'Ocultar materias tomadas del grafo'}
              className="toggle-btn"
              style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', flexShrink: 0, userSelect: 'none', background: 'none', border: 'none', padding: 0 }}
            >
              <div style={{
                width: 30, height: 17, borderRadius: 9, position: 'relative',
                background: hideTaken ? '#94a3b8' : '#334155',
                border: '1px solid #475569',
                transition: 'background 0.2s',
                flexShrink: 0,
              }}>
                <div style={{
                  width: 13, height: 13, borderRadius: '50%', background: '#fff',
                  position: 'absolute', top: 1,
                  left: hideTaken ? 15 : 1,
                  transition: 'left 0.2s',
                }} />
              </div>
              <span style={{ fontSize: 16, color: '#94a3b8', whiteSpace: 'nowrap' }}>Ocultar tomadas</span>
            </button>
          )}

          {/* Max credits input + generate plan */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexShrink: 0,
            }}
            >
            <label
              htmlFor="max-credits-input"
              style={{
                fontSize: 14,
                color: '#94a3b8',
                whiteSpace: 'nowrap',
                cursor: 'default',
              }}
            >
              Máx cr/sem:
            </label>
            
            <input
              id="max-credits-input"
              type="number"
              value={maxCredits}
              min={4}
              max={24}
              step={1}
              inputMode="numeric"
              aria-label="Máximo de créditos por semestre"
              onChange={(e) => {
                const parsed = Number(e.target.value);
            
                if (isNaN(parsed)) return;
            
                setMaxCredits(Math.min(99, Math.max(1, parsed)));
              }}
              style={{
                width: 52,
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: 6,
                color: '#e2e8f0',
                fontSize: 14,
                fontWeight: 600,
                padding: '6px 8px',
                textAlign: 'center',
                outline: 'none',
                transition: 'border 0.2s, box-shadow 0.2s',
              }}
              onFocus={(e) => {
                e.target.style.border = '1px solid #3b82f6';
                e.target.style.boxShadow = '0 0 0 2px rgba(59,130,246,0.3)';
              }}
            />
            </div>

          <HeaderBtn
            onClick={handleGeneratePlan}
            active={false}
            color="#34d399"
            disabled={dragDropMode}
            title={`Genera el horario óptimo (máx ${maxCredits} cr/semestre)`}
          >
            📅 Generar plan
          </HeaderBtn>

          {plan && !dragDropMode && (
            <HeaderBtn
              onClick={handleEnterDragDrop}
              active={false}
              color="#a78bfa"
              title="Reorganiza el plan arrastrando materias entre semestres"
            >
              ✏ Editar plan
            </HeaderBtn>
          )}

          {dragDropMode && (
            <HeaderBtn
              onClick={handleExitDragDrop}
              active={true}
              color="#a78bfa"
              title="Salir del modo de edición"
            >
              ✓ Listo
            </HeaderBtn>
          )}

          {(takenIds.size > 0 || currentIds.size > 0 || plan) && (
            <HeaderBtn
              onClick={handleReset}
              active={false}
              color="#f87171"
              title="Limpiar todas las selecciones y el plan"
            >
              ✕ Reiniciar
            </HeaderBtn>
          )}
        </div>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* ── Sidebar backdrop (mobile only) ─────────────────────────────────── */}
        {isMobile && sidebarOpen && (
          <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        )}

        {/* ── Left sidebar ───────────────────────────────────────────────────── */}
        <aside
          style={
            isMobile
              ? {
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  bottom: 0,
                  width: 280,
                  background: '#1e293b',
                  borderRight: '1px solid #334155',
                  overflowY: 'auto',
                  flexShrink: 0,
                  zIndex: 50,
                  transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
                  transition: 'transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                }
              : isTablet
              ? { width: 200, background: '#1e293b', borderRight: '1px solid #334155', overflowY: 'auto', flexShrink: 0 }
              : { width: 230, background: '#1e293b', borderRight: '1px solid #334155', overflowY: 'auto', flexShrink: 0 }
          }
        >
          {/* Course search — always visible */}
          <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155' }}>
            <input
              type="search"
              placeholder="Buscar materia…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar materia por nombre o código"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                background: '#0f172a',
                border: `1px solid ${searchQuery ? '#60a5fa' : '#334155'}`,
                borderRadius: 6,
                color: '#e2e8f0',
                fontSize: 16,
                padding: '5px 8px',
                outline: 'none',
              }}
            />
            {searchMatchIds !== null && (
              <p style={{ margin: '4px 0 0', fontSize: 16, color: '#94a3b8' }}>
                {searchMatchIds.size} resultado{searchMatchIds.size !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          {/* Area filter */}
          <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid #334155' }}>
            <SectionTitle
              collapsed={collapsedSections.has('areas')}
              onToggle={() => toggleSection('areas')}
            >
              Áreas — clic para filtrar
            </SectionTitle>
            {!collapsedSections.has('areas') && AREA_ORDER.map((area) => {
              const meta = AREA_META[area];
              const hidden = hiddenAreas.has(area);
              return (
                <button
                  key={area}
                  onClick={() => toggleArea(area)}
                  className="area-filter-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '3px 0',
                    opacity: hidden ? 0.3 : 1,
                    transition: 'opacity 0.15s',
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 4,
                      background: meta.bg,
                      flexShrink: 0,
                      border: `1px solid ${meta.border}`,
                    }}
                  />
                  <span style={{ fontSize: 16, color: '#cbd5e1', textAlign: 'left', lineHeight: 1.3 }}>
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Visual legend */}
          <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155' }}>
            <SectionTitle
              collapsed={collapsedSections.has('leyenda')}
              onToggle={() => toggleSection('leyenda')}
            >
              Leyenda
            </SectionTitle>
            {!collapsedSections.has('leyenda') && (
              <>
                {[
                  { color: '#fbbf24', border: '#b45309', label: 'Seleccionado' },
                  { color: '#60a5fa', border: '#2563eb', label: 'Prerrequisito' },
                  { color: '#f87171', border: '#dc2626', label: 'Dependiente' },
                  { color: '#16a34a', border: '#15803d', label: 'Ya tomada' },
                  { color: '#3b82f6', border: '#1d4ed8', label: 'En curso' },
                ].map(({ color, border, label }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: color, border: `1px solid ${border}`, flexShrink: 0 }} />
                    <span style={{ fontSize: 16, color: '#94a3b8' }}>{label}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
                  <span style={{ width: 12, height: 12, border: '1.5px dashed #ffffffaa', borderRadius: 3, flexShrink: 0 }} />
                  <span style={{ fontSize: 16, color: '#94a3b8' }}>Electiva</span>
                </div>
                {dragDropMode && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: '#ef4444', border: '1px solid #dc2626', flexShrink: 0 }} />
                    <span style={{ fontSize: 16, color: '#fca5a5' }}>Prereq inválido</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Current-semester stats */}
          {currentIds.size > 0 && !plan && (
            <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155', background: '#0d1e3a' }}>
              <SectionTitle
                color="#93c5fd"
                collapsed={collapsedSections.has('encurso')}
                onToggle={() => toggleSection('encurso')}
              >
                En curso
              </SectionTitle>
              {!collapsedSections.has('encurso') && (
                <>
                  <InfoRow label="Materias" value={`${currentStats.count}`} />
                  <InfoRow label="Créditos" value={`${currentStats.credits}`} />
                </>
              )}
            </div>
          )}

          {/* Taken stats */}
          {takenIds.size > 0 && !plan && (
            <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155', background: '#0f2b1a' }}>
              <SectionTitle
                color="#86efac"
                collapsed={collapsedSections.has('tomadas')}
                onToggle={() => toggleSection('tomadas')}
              >
                Materias tomadas
              </SectionTitle>
              {!collapsedSections.has('tomadas') && (
                <>
                  <InfoRow label="Materias" value={`${takenStats.count}`} />
                  <InfoRow label="Créditos" value={`${takenStats.credits}`} />
                  <InfoRow
                    label="Por tomar"
                    value={`${allCourses.length - takenStats.count - currentStats.count} materias`}
                  />
                  <button
                    onClick={handleGeneratePlan}
                    className="generate-plan-btn"
                    style={{
                      marginTop: 8,
                      width: '100%',
                      background: '#166534',
                      border: '1px solid #16a34a',
                      borderRadius: 6,
                      color: '#86efac',
                      fontSize: 16,
                      fontWeight: 600,
                      padding: '5px 0',
                      cursor: 'pointer',
                    }}
                  >
                    📅 Generar plan óptimo
                  </button>
                </>
              )}
            </div>
          )}

          {/* Generated plan summary */}
          {displayPlan && (
            <div style={{ borderBottom: '1px solid #1e4027', background: '#0f2b1a' }}>
              <div style={{ padding: '8px 12px' }}>
                <SectionTitle
                  color={scheduleWarning ? '#fb923c' : dragDropMode ? '#a78bfa' : '#34d399'}
                  collapsed={collapsedSections.has('plan')}
                  onToggle={() => toggleSection('plan')}
                >
                  {dragDropMode ? 'Plan — editando' : 'Plan generado'}
                </SectionTitle>
                {!collapsedSections.has('plan') && (
                  <>
                    <InfoRow label="Semestres" value={`${planStats!.semesters}`} />
                    <InfoRow label="Créditos rest." value={`${planStats!.totalCr}`} />
                    <InfoRow label="Materias rest." value={`${planStats!.remaining}`} />
                    <InfoRow label="Máx/semestre" value={`${maxCredits} cr`} />
                    {dragDropMode && violatingIds.size > 0 && (
                      <div
                        role="alert"
                        style={{
                          marginTop: 8,
                          padding: '6px 8px',
                          background: '#450a0a',
                          border: '1px solid #b91c1c',
                          borderRadius: 5,
                          fontSize: 14,
                          color: '#fca5a5',
                          lineHeight: 1.4,
                        }}
                      >
                        ⚠ {violatingIds.size} materia{violatingIds.size > 1 ? 's' : ''} con prereq inválido
                      </div>
                    )}
                    {scheduleWarning && (
                      <div
                        role="alert"
                        style={{
                          marginTop: 8,
                          padding: '6px 8px',
                          background: '#450a0a',
                          border: '1px solid #b91c1c',
                          borderRadius: 5,
                          fontSize: 14,
                          color: '#fca5a5',
                          lineHeight: 1.4,
                        }}
                      >
                        ⚠ {scheduleWarning}
                      </div>
                    )}
                    <button
                      onClick={handleCopyPlan}
                      style={{
                        marginTop: 8,
                        width: '100%',
                        background: copyStatus === 'copied' ? '#14532d' : '#0f172a',
                        border: `1px solid ${copyStatus === 'copied' ? '#16a34a' : copyStatus === 'error' ? '#f87171' : '#334155'}`,
                        borderRadius: 6,
                        color: copyStatus === 'copied' ? '#86efac' : copyStatus === 'error' ? '#f87171' : '#94a3b8',
                        fontSize: 16,
                        fontWeight: 600,
                        padding: '5px 0',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      {copyStatus === 'copied' ? '✓ Copiado' : copyStatus === 'error' ? '✕ Error al copiar' : '⎘ Copiar plan'}
                    </button>
                    <button
                      onClick={handleExportPdf}
                      style={{
                        marginTop: 6,
                        width: '100%',
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: 6,
                        color: '#94a3b8',
                        fontSize: 16,
                        fontWeight: 600,
                        padding: '5px 0',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      ⬇ Exportar PDF
                    </button>
                  </>
                )}
              </div>
              {/* Semester list — shown when plan section is not collapsed */}
              {!collapsedSections.has('plan') && (
                <div style={{ padding: '0 0 6px' }}>
                  {displayPlan.semesters.map((sem) => (
                    <PlanSemesterRow key={sem.semester} sem={sem} courseMap={courseMap} violatingIds={violatingIds} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Stats */}
          {!displayPlan && (
            <div style={{ padding: '8px 12px' }}>
              <SectionTitle
                collapsed={collapsedSections.has('stats')}
                onToggle={() => toggleSection('stats')}
              >
                Estadísticas
              </SectionTitle>
              {!collapsedSections.has('stats') && (
                <>
                  <InfoRow label="Total materias" value={`${allCourses.length}`} />
                  <InfoRow
                    label="Obligatorias"
                    value={`${allCourses.filter((c) => !c.isElective).length}`}
                  />
                  <InfoRow
                    label="Total créditos"
                    value={`${allCourses.reduce((s, c) => s + c.credits, 0)}`}
                  />
                </>
              )}
            </div>
          )}
        </aside>

        {/* ── Main graph ─────────────────────────────────────────────────────── */}
        <main style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <StudyPlanGraph
            selectedId={selectedId}
            ancestors={ancestors}
            descendants={descendants}
            hiddenAreas={hiddenAreas}
            takenIds={takenIds}
            currentIds={currentIds}
            markMode={markMode !== 'none'}
            hideTaken={hideTaken}
            plan={displayPlan}
            searchMatchIds={searchMatchIds}
            onSelectCourse={handleSelectCourse}
            onHeaderSemesterClick={handleHeaderSemesterClick}
            dragDropMode={dragDropMode}
            violatingIds={violatingIds}
            onCourseDrop={handleCourseDrop}
            showMiniMap={!isMobile}
          />
        </main>

        {/* ── Course detail panel (only in view mode) ─────────────────────── */}
        {selectedCourse && markMode === 'none' && (
          <DetailPanel
            course={selectedCourse}
            ancestors={ancestors}
            descendants={descendants}
            takenIds={takenIds}
            courseMap={courseMap}
            onClose={() => setSelectedId(null)}
            onNavigate={setSelectedId}
            isMobile={isMobile}
          />
        )}
      </div>
    </div>
  );
}

// ── Small helper UI components ─────────────────────────────────────────────────

function HeaderBtn({
  children,
  onClick,
  active,
  color,
  disabled = false,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active: boolean;
  color: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="header-btn"
      style={{
        background: active ? `${color}22` : '#0f172a',
        border: `1px solid ${active ? color : '#334155'}`,
        borderRadius: 6,
        color: active ? color : '#94a3b8',
        fontSize: 16,
        fontWeight: 600,
        padding: '5px 10px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  );
}

function SectionTitle({
  children,
  color = '#94a3b8',
  collapsed,
  onToggle,
}: {
  children: React.ReactNode;
  color?: string;
  collapsed?: boolean;
  onToggle?: () => void;
}) {
  const baseStyle: React.CSSProperties = {
    fontSize: 16,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color,
    paddingBottom: 4,
    borderBottom: '1px solid #1e3a52',
    margin: 0,
  };

  if (onToggle) {
    return (
      <button
        onClick={onToggle}
        style={{
          ...baseStyle,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          background: 'none',
          border: 'none',
          borderBottom: '1px solid #1e3a52',
          cursor: 'pointer',
          padding: '0 0 4px',
          marginBottom: collapsed ? 0 : 7,
          userSelect: 'none',
        }}
      >
        <span>{children}</span>
        <span style={{ fontSize: 12, opacity: 0.5, marginLeft: 4 }}>{collapsed ? '▶' : '▼'}</span>
      </button>
    );
  }

  return <p style={{ ...baseStyle, marginBottom: 7 }}>{children}</p>;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
      <span style={{ fontSize: 16, color: '#94a3b8' }}>{label}</span>
      <span style={{ fontSize: 16, color: '#94a3b8', fontWeight: 600 }}>{value}</span>
    </div>
  );
}

// Colour palette matching CourseNode's plan-sem badge colours
const PLAN_SEM_COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#dc2626',
  '#d97706', '#16a34a', '#0891b2', '#7c3aed',
  '#4f46e5', '#0d9488', '#b45309', '#6d28d9',
];

function PlanSemesterRow({
  sem,
  courseMap,
  violatingIds = new Set(),
}: {
  sem: ScheduledSemester;
  courseMap: Map<string, Course>;
  violatingIds?: Set<string>;
}) {
  const color = PLAN_SEM_COLORS[(sem.semester - 1) % PLAN_SEM_COLORS.length];
  const semViolations = sem.courses.filter((c) => violatingIds.has(c.id)).length;
  return (
    <div
      style={{
        padding: '6px 12px',
        borderBottom: '1px solid #1e293b',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 4,
        }}
      >
        <span style={{ fontSize: 16, fontWeight: 700, color }}>
          Semestre {sem.semester}
        </span>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {semViolations > 0 && (
            <span style={{ fontSize: 14, color: '#fca5a5', fontWeight: 700 }}>⚠{semViolations}</span>
          )}
          <span
            style={{
              background: `${color}22`,
              border: `1px solid ${color}55`,
              borderRadius: 10,
              fontSize: 14,
              color,
              padding: '1px 6px',
            }}
          >
            {sem.totalCredits} cr
          </span>
        </div>
      </div>
      {sem.courses.map((c) => {
        const course = courseMap.get(c.id);
        if (!course) return null;
        const isViolating = violatingIds.has(c.id);
        return (
          <div
            key={c.id}
            className="plan-course-row"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              marginBottom: 2,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: 2,
                background: isViolating ? '#ef4444' : AREA_META[course.area].bg,
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 14, color: isViolating ? '#fca5a5' : '#94a3b8', lineHeight: 1.3 }}>
              <span style={{ color: isViolating ? '#fca5a5' : '#cbd5e1', fontFamily: 'monospace', fontWeight: 600 }}>
                {course.code}
              </span>{' '}
              <span style={{ color: '#64748b' }}>·</span>{' '}
              {course.name}
            </span>
            <span style={{ fontSize: 14, color: isViolating ? '#fca5a5' : '#475569', marginLeft: 'auto', flexShrink: 0 }}>
              {isViolating ? '⚠' : `${course.credits}cr`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ── Detail panel ──────────────────────────────────────────────────────────────

interface DetailPanelProps {
  course: Course;
  ancestors: Set<string>;
  descendants: Set<string>;
  takenIds: Set<string>;
  courseMap: Map<string, Course>;
  onClose: () => void;
  onNavigate: (id: string) => void;
  isMobile?: boolean;
}

function DetailPanel({
  course,
  ancestors,
  descendants,
  takenIds,
  courseMap,
  onClose,
  onNavigate,
  isMobile = false,
}: DetailPanelProps) {
  const meta = AREA_META[course.area];
  const taken = takenIds.has(course.id);

  const directPrereqs = course.prerequisites
    .map((id) => courseMap.get(id))
    .filter(Boolean) as Course[];

  const directDependents = allCourses.filter((c) => c.prerequisites.includes(course.id));

  return (
    <aside
      className="detail-panel"
      style={
        isMobile
          ? {
              position: 'fixed',
              left: 0,
              right: 0,
              bottom: 0,
              height: '55vh',
              maxHeight: '55vh',
              background: '#1e293b',
              borderTop: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              zIndex: 51,
            }
          : {
              width: 270,
              background: '#1e293b',
              borderLeft: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              flexShrink: 0,
            }
      }
    >
      {/* Course header */}
      <div
        style={{
          background: taken ? '#14532d' : meta.bg,
          padding: '10px 14px',
          borderBottom: `3px solid ${taken ? '#16a34a' : meta.border}`,
          position: 'relative',
        }}
      >
        <button
          onClick={onClose}
          aria-label="Cerrar panel"
          className="close-btn"
          style={{
            position: 'absolute', top: 8, right: 10,
            background: 'rgba(0,0,0,0.3)', border: 'none', borderRadius: '50%',
            color: '#fff', cursor: 'pointer', width: 22, height: 22,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, lineHeight: 1,
          }}
        >
          ×
        </button>
        {taken && (
          <span style={{ fontSize: 14, color: '#86efac', fontWeight: 700, marginBottom: 2, display: 'block' }}>
            ✓ TOMADA
          </span>
        )}
        <p style={{ margin: '0 0 2px', fontSize: 14, fontFamily: 'monospace', color: 'rgba(255,255,255,0.7)', fontWeight: 700 }}>
          {course.code}
        </p>
        <h2 style={{ margin: '0 24px 6px 0', fontSize: 16, fontWeight: 700, color: '#fff', lineHeight: 1.3 }}>
          {course.name}
        </h2>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Badge>{course.credits} créditos</Badge>
          <Badge>Semestre {course.semester}</Badge>
          {course.isElective && <Badge>Electiva</Badge>}
        </div>
        <p style={{ margin: '5px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>{meta.label}</p>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
        <DetailSection title="Prerrequisitos directos" count={directPrereqs.length}>
          {directPrereqs.length === 0
            ? <Muted>Ninguno</Muted>
            : directPrereqs.map((c) => (
                <CourseChip key={c.id} course={c} color="#60a5fa" taken={takenIds.has(c.id)} onClick={onNavigate} />
              ))}
        </DetailSection>

        {ancestors.size > directPrereqs.length && (
          <DetailSection title="Todos los prerrequisitos" count={ancestors.size}>
            {[...ancestors]
              .map((id) => courseMap.get(id))
              .filter((c): c is Course => !!c && !directPrereqs.find((d) => d.id === c.id))
              .map((c) => (
                <CourseChip key={c.id} course={c} color="#3b82f6" taken={takenIds.has(c.id)} onClick={onNavigate} />
              ))}
          </DetailSection>
        )}

        <DetailSection title="Materias que la requieren" count={directDependents.length}>
          {directDependents.length === 0
            ? <Muted>Ninguna</Muted>
            : directDependents.map((c) => (
                <CourseChip key={c.id} course={c} color="#f87171" taken={takenIds.has(c.id)} onClick={onNavigate} />
              ))}
        </DetailSection>

        {descendants.size > directDependents.length && (
          <DetailSection title="Todos los dependientes" count={descendants.size}>
            {[...descendants]
              .map((id) => courseMap.get(id))
              .filter((c): c is Course => !!c && !directDependents.find((d) => d.id === c.id))
              .map((c) => (
                <CourseChip key={c.id} course={c} color="#ef4444" taken={takenIds.has(c.id)} onClick={onNavigate} />
              ))}
          </DetailSection>
        )}
      </div>
    </aside>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 14, fontWeight: 600, borderRadius: 4, padding: '2px 7px' }}>
      {children}
    </span>
  );
}

function DetailSection({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <p style={{ margin: '0 0 5px', fontSize: 14, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#94a3b8', display: 'flex', justifyContent: 'space-between' }}>
        {title}
        <span style={{ background: '#334155', borderRadius: 8, padding: '0 5px', color: '#94a3b8' }}>{count}</span>
      </p>
      {children}
    </div>
  );
}

function CourseChip({ course, color, taken, onClick }: { course: Course; color: string; taken: boolean; onClick: (id: string) => void }) {
  const meta = AREA_META[course.area];
  return (
    <button
      onClick={() => onClick(course.id)}
      className="course-chip-btn"
      style={{
        display: 'flex', alignItems: 'center', gap: 6, width: '100%',
        background: taken ? '#0f2b1a' : '#0f172a',
        border: `1px solid ${taken ? '#16a34a44' : `${color}44`}`,
        borderLeft: `3px solid ${taken ? '#16a34a' : color}`,
        borderRadius: 5, cursor: 'pointer', padding: '4px 7px', marginBottom: 3, textAlign: 'left',
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: 2, background: taken ? '#16a34a' : meta.bg, flexShrink: 0 }} />
      <span style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.3 }}>
        <span style={{ color: taken ? '#86efac' : '#cbd5e1', fontWeight: 600, fontFamily: 'monospace' }}>
          {course.code}
        </span>{' '}
        — {course.name}
        {taken && <span style={{ marginLeft: 4, color: '#86efac' }}>✓</span>}
      </span>
    </button>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: 0, fontSize: 14, color: '#475569', fontStyle: 'italic' }}>{children}</p>;
}
