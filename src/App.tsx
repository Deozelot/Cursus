import { useState, useCallback, useMemo, useEffect } from 'react';
import Graph from './components/graph/Graph';
import { useWindowWidth } from './hooks/useWindowWidth';
import { usePersistedState } from './hooks/usePersistedState';
import { CURRICULA, getCurriculum, DEFAULT_CURRICULUM_ID } from './data/curricula';
import { CurriculumProvider } from './context/CurriculumContext';
import { getAncestors, getDescendants } from './utils/graphTraversal';
import { generatePlan } from './utils/scheduler';
import type { PlanResult, ScheduledSemester } from './utils/scheduler';
import { AREA_META } from './types';
import type { AreaType, Course, Curriculum } from './types';
import { pendingCount } from './utils/curriculumUtils';
import { NEW_PLAN_ID } from './data/transition';
import { exportPlanToPdf } from './utils/pdfExport';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';
import DetailPanel from './components/layout/DetailPanel';

/**
 * Courses in the edited plan whose requirements are not met:
 *   • a prerequisite must be done or planned in an EARLIER semester;
 *   • a corequisite must be done or planned in the SAME or an earlier semester.
 * Choice-group alternatives left out of the plan (`skippedIds`) count as satisfied.
 */
function computeViolations(
  semesters: ScheduledSemester[],
  takenIds: Set<string>,
  currentIds: Set<string>,
  skippedIds: Set<string>,
): Set<string> {
  const semesterOf = new Map<string, number>();
  for (const sem of semesters) {
    for (const course of sem.courses) {
      semesterOf.set(course.id, sem.semester);
    }
  }
  const isDone = (id: string) => takenIds.has(id) || currentIds.has(id) || skippedIds.has(id);
  const violations = new Set<string>();
  for (const sem of semesters) {
    for (const course of sem.courses) {
      const s = sem.semester;
      const prereqBad = course.prerequisites.some((id) => {
        if (isDone(id)) return false;
        const reqSem = semesterOf.get(id);
        return reqSem === undefined || reqSem >= s;
      });
      const coreqBad = (course.corequisites ?? []).some((id) => {
        if (isDone(id)) return false;
        const reqSem = semesterOf.get(id);
        return reqSem === undefined || reqSem > s;
      });
      if (prereqBad || coreqBad) violations.add(course.id);
    }
  }
  return violations;
}

/** Keeps only the first member of each choice group (used when marking a whole semester). */
function oneOfEachChoiceGroup(list: Course[], alreadyMarked: Set<string>): Course[] {
  const marked = new Set(list.filter((c) => c.choiceGroup && alreadyMarked.has(c.id)).map((c) => c.choiceGroup));
  const seen = new Set<string>();
  return list.filter((c) => {
    if (!c.choiceGroup) return true;
    if (marked.has(c.choiceGroup)) return alreadyMarked.has(c.id);
    if (seen.has(c.choiceGroup)) return false;
    seen.add(c.choiceGroup);
    return true;
  });
}

/** Root: picks the study plan and remounts the planner when it changes. */
export default function App() {
  const [curriculumId, setCurriculumId] = usePersistedState<string>(
    'cursus:curriculum',
    DEFAULT_CURRICULUM_ID,
    (v) => v,
    (raw) => getCurriculum(raw).id,
  );
  const curriculum = getCurriculum(curriculumId);

  return (
    <CurriculumProvider value={curriculum}>
      {/* key: per-plan state (taken/current/plan) is reloaded from scratch for each plan */}
      <Planner key={curriculum.id} curriculum={curriculum} onCurriculumChange={setCurriculumId} />
    </CurriculumProvider>
  );
}

interface PlannerProps {
  curriculum: Curriculum;
  onCurriculumChange: (id: string) => void;
}

function Planner({ curriculum, onCurriculumChange }: PlannerProps) {
  const allCourses = curriculum.courses;

  // ── Core UI state ──────────────────────────────────────────────────────────
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hiddenAreas, setHiddenAreas] = usePersistedState<Set<AreaType>>(
    'cursus:hiddenAreas',
    new Set<AreaType>(),
    (v) => JSON.stringify([...v]),
    (raw) => new Set((JSON.parse(raw) as string[]).filter((a): a is AreaType => a in AREA_META)),
  );

  // ── Taken-courses + plan state ─────────────────────────────────────────────
  type MarkModeType = 'none' | 'taken' | 'current';
  const [markMode, setMarkMode] = useState<MarkModeType>('none');
  const courseIds = useMemo(() => new Set(allCourses.map((c) => c.id)), [allCourses]);
  // Progress is stored per plan: course ids differ between plans
  const [takenIds, setTakenIds] = usePersistedState<Set<string>>(
    `cursus:${curriculum.id}:takenIds`,
    new Set<string>(),
    (v) => JSON.stringify([...v]),
    (raw) => new Set((JSON.parse(raw) as string[]).filter((id) => courseIds.has(id))),
  );
  const [currentIds, setCurrentIds] = usePersistedState<Set<string>>(
    `cursus:${curriculum.id}:currentIds`,
    new Set<string>(),
    (v) => JSON.stringify([...v]),
    (raw) => new Set((JSON.parse(raw) as string[]).filter((id) => courseIds.has(id))),
  );
  // Transition rules: old-plan course id → new-plan course id it was completed with
  const [satisfiedViaRaw, setSatisfiedViaRaw] = usePersistedState<Record<string, string>>(
    `cursus:${curriculum.id}:satisfiedVia`,
    {},
    (v) => JSON.stringify(v),
    (raw) => {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return Object.fromEntries(
        Object.entries(parsed).filter(
          (e): e is [string, string] => courseIds.has(e[0]) && typeof e[1] === 'string',
        ),
      );
    },
  );
  // Only entries whose course is still marked taken are meaningful
  const satisfiedVia = useMemo(
    () => new Map(Object.entries(satisfiedViaRaw).filter(([oldId]) => takenIds.has(oldId))),
    [satisfiedViaRaw, takenIds],
  );
  // Drop stale entries when a course is unmarked by any other path (mark mode, reset)
  useEffect(() => {
    if (Object.keys(satisfiedViaRaw).length !== satisfiedVia.size) {
      setSatisfiedViaRaw(Object.fromEntries(satisfiedVia));
    }
  }, [satisfiedVia, satisfiedViaRaw, setSatisfiedViaRaw]);
  const satisfiedViaCodes = useMemo(() => {
    const newCourses = new Map(getCurriculum(NEW_PLAN_ID).courses.map((c) => [c.id, c.code]));
    return new Map([...satisfiedVia].map(([oldId, newId]) => [oldId, newCourses.get(newId) ?? newId]));
  }, [satisfiedVia]);

  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [hideTaken, setHideTaken] = useState(false);
  const [maxCredits, setMaxCredits] = usePersistedState<number>(
    'cursus:maxCredits',
    20,
    String,
    (raw) => { const n = parseInt(raw, 10); return !isNaN(n) && n >= 1 && n <= 99 ? n : 20; },
  );
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = usePersistedState<Set<string>>(
    'cursus:collapsedSections',
    new Set(['leyenda', 'stats']),
    (v) => JSON.stringify([...v]),
    (raw) => new Set(JSON.parse(raw) as string[]),
  );
  const [dragDropMode, setDragDropMode] = useState(false);
  const [customSemesters, setCustomSemesters] = useState<ScheduledSemester[] | null>(null);
  const [theme, setTheme] = usePersistedState<'dark' | 'light'>(
    'cursus:theme',
    'dark',
    (v) => v,
    (raw) => (raw === 'light' ? 'light' : 'dark'),
  );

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
    [allCourses, selectedId, markMode],
  );

  const ancestors = useMemo(
    () => (selectedId && markMode === 'none' ? getAncestors(selectedId, allCourses) : new Set<string>()),
    [allCourses, selectedId, markMode],
  );

  const descendants = useMemo(
    () =>
      selectedId && markMode === 'none' ? getDescendants(selectedId, allCourses) : new Set<string>(),
    [allCourses, selectedId, markMode],
  );

  const courseMap = useMemo(() => new Map(allCourses.map((c) => [c.id, c])), [allCourses]);

  const displayPlan = useMemo(() => {
    if (!plan) return null;
    if (customSemesters) return { ...plan, semesters: customSemesters };
    return plan;
  }, [plan, customSemesters]);

  const violatingIds = useMemo(() => {
    if (!customSemesters || !dragDropMode || !plan) return new Set<string>();
    return computeViolations(customSemesters, takenIds, currentIds, new Set(plan.skipped.map((c) => c.id)));
  }, [customSemesters, dragDropMode, takenIds, currentIds, plan]);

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

  const clearHiddenAreas = useCallback(() => {
    setHiddenAreas(new Set<AreaType>());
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
  }, [allCourses, takenIds, currentIds, maxCredits]);

  /** Mark an old-plan course as completed with a new-plan course (newId), or undo it (null). */
  const handleSatisfyVia = useCallback((oldId: string, newId: string | null) => {
    setSatisfiedViaRaw((prev) => {
      const next = { ...prev };
      if (newId) next[oldId] = newId;
      else delete next[oldId];
      return next;
    });
    setTakenIds((prev) => {
      const next = new Set(prev);
      if (newId) next.add(oldId);
      else next.delete(oldId);
      return next;
    });
    if (newId) setCurrentIds((prev) => { const next = new Set(prev); next.delete(oldId); return next; });
    setPlan(null);
    setCustomSemesters(null);
    setDragDropMode(false);
    setHideTaken(false);
  }, [setSatisfiedViaRaw, setTakenIds, setCurrentIds]);

  const handleReset = useCallback(() => {
    setSatisfiedViaRaw({});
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
    exportPlanToPdf(displayPlan, maxCredits, curriculum.label);
  }, [displayPlan, maxCredits, curriculum.label]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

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


  const handleCourseDrop = useCallback((courseId: string, targetSem: number) => {
    const course = courseMap.get(courseId);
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
  }, [courseMap]);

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
  }, [allCourses, currentIds]);

  const handleHeaderSemesterClick = useCallback(
    (headerId: string) => {
      if (markMode === 'none') return;
      let semCourses: Course[];
      if (headerId.startsWith('header-orig-')) {
        const sem = parseInt(headerId.replace('header-orig-', ''));
        // Only one course per choice group: the student takes just one of them
        semCourses = oneOfEachChoiceGroup(
          allCourses.filter((c) => c.semester === sem),
          markMode === 'taken' ? takenIds : currentIds,
        );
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
    [allCourses, markMode, plan, takenIds, currentIds],
  );

  // ── Plan summary stats ─────────────────────────────────────────────────────
  const planStats = useMemo(() => {
    if (!displayPlan) return null;
    const totalCr = displayPlan.semesters.reduce((s, sem) => s + sem.totalCredits, 0);
    const remaining = pendingCount(allCourses, takenIds);
    return { semesters: displayPlan.semesters.length, totalCr, remaining };
  }, [allCourses, displayPlan, takenIds]);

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
  }, [allCourses, searchQuery]);

  const takenStats = useMemo(() => {
    const taken = allCourses.filter((c) => takenIds.has(c.id));
    return {
      count: taken.length,
      credits: taken.reduce((s, c) => s + c.credits, 0),
    };
  }, [allCourses, takenIds]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app-shell">
      <a href="#graph" className="skip-link">Saltar al grafo</a>
      <Header
        curricula={CURRICULA}
        curriculumId={curriculum.id}
        onCurriculumChange={onCurriculumChange}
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
        theme={theme}
        onThemeChange={setTheme}
        onToggleMarkTaken={toggleMarkTaken}
        onToggleMarkCurrent={toggleMarkCurrent}
        onGeneratePlan={handleGeneratePlan}
        onEnterDragDrop={handleEnterDragDrop}
        onExitDragDrop={handleExitDragDrop}
        onReset={handleReset}
      />

      <div className="app-main">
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
          onClearHiddenAreas={clearHiddenAreas}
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
          takenIds={takenIds}
          currentIds={currentIds}
        />

        {/* ── Main graph ─────────────────────────────────────────────────────── */}
        <main id="graph" className="app-graph-main">
          <Graph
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
            satisfiedViaCodes={satisfiedViaCodes}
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
            currentIds={currentIds}
            satisfiedVia={satisfiedVia}
            onSatisfyVia={handleSatisfyVia}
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

