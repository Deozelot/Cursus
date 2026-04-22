import { useState, useCallback, useMemo, useEffect } from 'react';
import StudyPlanGraph from './components/graph/StudyPlanGraph';
import { useWindowWidth } from './hooks/useWindowWidth';
import { courses as allCourses } from './data/courses';
import { getAncestors, getDescendants } from './utils/graph';
import { generatePlan } from './utils/scheduler';
import type { PlanResult, ScheduledSemester } from './utils/scheduler';
import { AREA_META } from './types';
import type { AreaType } from './types';
import { exportPlanToPdf } from './utils/pdfExport';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';
import DetailPanel from './components/layout/DetailPanel';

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
      <Header
        isMobile={isMobile}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        markMode={markMode}
        hasPlan={!!plan}
        dragDropMode={dragDropMode}
        violatingCount={violatingIds.size}
        displayPlan={displayPlan}
        scheduleWarning={scheduleWarning}
        planStats={planStats}
        takenCount={takenIds.size}
        currentCount={currentIds.size}
        hideTaken={hideTaken}
        onToggleHideTaken={toggleHideTaken}
        maxCredits={maxCredits}
        onMaxCreditsChange={setMaxCredits}
        onToggleMarkTaken={toggleMarkTaken}
        onToggleMarkCurrent={toggleMarkCurrent}
        onGeneratePlan={handleGeneratePlan}
        onEnterDragDrop={handleEnterDragDrop}
        onExitDragDrop={handleExitDragDrop}
        onReset={handleReset}
      />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* ── Sidebar backdrop (mobile only) ─────────────────────────────────── */}
        {isMobile && sidebarOpen && (
          <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        )}

        <Sidebar
          isMobile={isMobile}
          isTablet={isTablet}
          sidebarOpen={sidebarOpen}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchMatchIds={searchMatchIds}
          collapsedSections={collapsedSections}
          onToggleSection={toggleSection}
          hiddenAreas={hiddenAreas}
          onToggleArea={toggleArea}
          dragDropMode={dragDropMode}
          currentCount={currentIds.size}
          currentStats={currentStats}
          takenCount={takenIds.size}
          takenStats={takenStats}
          onGeneratePlan={handleGeneratePlan}
          displayPlan={displayPlan}
          scheduleWarning={scheduleWarning}
          planStats={planStats}
          maxCredits={maxCredits}
          copyStatus={copyStatus}
          onCopyPlan={handleCopyPlan}
          onExportPdf={handleExportPdf}
          courseMap={courseMap}
          violatingIds={violatingIds}
        />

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

