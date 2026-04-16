import { useState, useCallback, useMemo } from 'react';
import StudyPlanGraph from './components/StudyPlanGraph';
import { courses as allCourses } from './data/courses';
import { getAncestors, getDescendants } from './utils/graph';
import { AREA_META, AREA_ORDER } from './types';
import type { AreaType, Course } from './types';

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hiddenAreas, setHiddenAreas] = useState<Set<AreaType>>(new Set());

  const selectedCourse = useMemo(
    () => allCourses.find((c) => c.id === selectedId) ?? null,
    [selectedId],
  );

  const ancestors = useMemo(
    () => (selectedId ? getAncestors(selectedId, allCourses) : new Set<string>()),
    [selectedId],
  );

  const descendants = useMemo(
    () => (selectedId ? getDescendants(selectedId, allCourses) : new Set<string>()),
    [selectedId],
  );

  const handleSelectCourse = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  const toggleArea = useCallback((area: AreaType) => {
    setHiddenAreas((prev) => {
      const next = new Set(prev);
      if (next.has(area)) next.delete(area);
      else next.add(area);
      return next;
    });
  }, []);

  const courseMap = useMemo(() => new Map(allCourses.map((c) => [c.id, c])), []);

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
      {/* ── Top header ───────────────────────────────────────────────── */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 20px',
          background: '#1e293b',
          borderBottom: '1px solid #334155',
          flexShrink: 0,
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 16,
              fontWeight: 700,
              color: '#f1f5f9',
              lineHeight: 1.2,
            }}
          >
            Visualizador Plan de Estudio
          </h1>
          <p style={{ margin: '2px 0 0', fontSize: 11, color: '#64748b' }}>
            Ingeniería de Sistemas y Computación · Universidad de los Andes · 2026-20
          </p>
        </div>

        {/* Hint */}
        <p style={{ margin: 0, fontSize: 11, color: '#64748b', flexShrink: 0 }}>
          Haz clic en un nodo para ver sus prerrequisitos
          <span style={{ color: '#60a5fa' }}> (azul)</span> y dependientes
          <span style={{ color: '#f87171' }}> (rojo)</span>
        </p>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* ── Left sidebar ─────────────────────────────────────────────── */}
        <aside
          style={{
            width: 220,
            background: '#1e293b',
            borderRight: '1px solid #334155',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {/* Legend / filter */}
          <div
            style={{
              padding: '12px 12px 8px',
              borderBottom: '1px solid #334155',
            }}
          >
            <p
              style={{
                margin: '0 0 8px',
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#94a3b8',
              }}
            >
              Áreas — clic para filtrar
            </p>
            {AREA_ORDER.map((area) => {
              const meta = AREA_META[area];
              const hidden = hiddenAreas.has(area);
              return (
                <button
                  key={area}
                  onClick={() => toggleArea(area)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '3px 0',
                    opacity: hidden ? 0.35 : 1,
                    transition: 'opacity 0.15s',
                  }}
                >
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: meta.bg,
                      flexShrink: 0,
                      border: `1px solid ${meta.border}`,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 11,
                      color: '#cbd5e1',
                      textAlign: 'left',
                      lineHeight: 1.3,
                    }}
                  >
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Edge legend */}
          <div style={{ padding: '10px 12px', borderBottom: '1px solid #334155' }}>
            <p
              style={{
                margin: '0 0 6px',
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#94a3b8',
              }}
            >
              Leyenda
            </p>
            {[
              { color: '#fbbf24', label: 'Nodo seleccionado' },
              { color: '#60a5fa', label: 'Prerrequisito' },
              { color: '#f87171', label: 'Dependiente' },
              { color: '#9ca3af', label: 'Otro curso' },
            ].map(({ color, label }) => (
              <div
                key={label}
                style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}
              >
                <span
                  style={{
                    width: 20,
                    height: 3,
                    background: color,
                    borderRadius: 2,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 11, color: '#94a3b8' }}>{label}</span>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 6 }}>
              <span
                style={{
                  width: 12,
                  height: 12,
                  border: '1.5px dashed #ffffffaa',
                  borderRadius: 3,
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Electiva</span>
            </div>
          </div>

          {/* Stats */}
          <div style={{ padding: '10px 12px' }}>
            <p
              style={{
                margin: '0 0 4px',
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#94a3b8',
              }}
            >
              Estadísticas
            </p>
            <p style={{ margin: '2px 0', fontSize: 11, color: '#64748b' }}>
              {allCourses.length} materias totales
            </p>
            <p style={{ margin: '2px 0', fontSize: 11, color: '#64748b' }}>
              {allCourses.filter((c) => !c.isElective).length} obligatorias
            </p>
            <p style={{ margin: '2px 0', fontSize: 11, color: '#64748b' }}>
              {allCourses.reduce((s, c) => s + c.credits, 0)} créditos totales
            </p>
          </div>
        </aside>

        {/* ── Main graph area ───────────────────────────────────────────── */}
        <main style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <StudyPlanGraph
            selectedId={selectedId}
            ancestors={ancestors}
            descendants={descendants}
            hiddenAreas={hiddenAreas}
            onSelectCourse={handleSelectCourse}
          />
        </main>

        {/* ── Right detail panel (slides in when a course is selected) ─── */}
        {selectedCourse && (
          <DetailPanel
            course={selectedCourse}
            ancestors={ancestors}
            descendants={descendants}
            courseMap={courseMap}
            onClose={() => setSelectedId(null)}
            onNavigate={setSelectedId}
          />
        )}
      </div>
    </div>
  );
}

// ── Detail panel component ────────────────────────────────────────────────────

interface DetailPanelProps {
  course: Course;
  ancestors: Set<string>;
  descendants: Set<string>;
  courseMap: Map<string, Course>;
  onClose: () => void;
  onNavigate: (id: string) => void;
}

function DetailPanel({
  course,
  ancestors,
  descendants,
  courseMap,
  onClose,
  onNavigate,
}: DetailPanelProps) {
  const meta = AREA_META[course.area];

  const directPrereqs = course.prerequisites
    .map((id) => courseMap.get(id))
    .filter(Boolean) as Course[];

  // Find direct dependents (courses that list this course as a prereq)
  const directDependents = allCourses.filter((c) => c.prerequisites.includes(course.id));

  return (
    <aside
      style={{
        width: 270,
        background: '#1e293b',
        borderLeft: '1px solid #334155',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {/* Course header */}
      <div
        style={{
          background: meta.bg,
          padding: '12px 14px',
          borderBottom: `3px solid ${meta.border}`,
          position: 'relative',
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 8,
            right: 10,
            background: 'rgba(0,0,0,0.3)',
            border: 'none',
            borderRadius: '50%',
            color: '#fff',
            cursor: 'pointer',
            width: 22,
            height: 22,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            lineHeight: 1,
          }}
          aria-label="Cerrar"
        >
          ×
        </button>
        <p
          style={{
            margin: '0 0 2px',
            fontSize: 10,
            fontFamily: 'monospace',
            color: 'rgba(255,255,255,0.75)',
            fontWeight: 700,
          }}
        >
          {course.code}
        </p>
        <h2
          style={{
            margin: '0 24px 6px 0',
            fontSize: 13,
            fontWeight: 700,
            color: '#fff',
            lineHeight: 1.3,
          }}
        >
          {course.name}
        </h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Badge color="rgba(255,255,255,0.2)">{course.credits} créditos</Badge>
          <Badge color="rgba(255,255,255,0.2)">Semestre {course.semester}</Badge>
          {course.isElective && <Badge color="rgba(255,255,255,0.2)">Electiva</Badge>}
        </div>
        <p
          style={{
            margin: '6px 0 0',
            fontSize: 10,
            color: 'rgba(255,255,255,0.65)',
          }}
        >
          {meta.label}
        </p>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px' }}>
        {/* Direct prerequisites */}
        <Section title="Prerrequisitos directos" count={directPrereqs.length}>
          {directPrereqs.length === 0 ? (
            <p style={emptyStyle}>Ninguno</p>
          ) : (
            directPrereqs.map((c) => (
              <CourseChip key={c.id} course={c} color="#60a5fa" onClick={onNavigate} />
            ))
          )}
        </Section>

        {/* All ancestors */}
        {ancestors.size > directPrereqs.length && (
          <Section title="Todos los prerrequisitos" count={ancestors.size}>
            {[...ancestors]
              .map((id) => courseMap.get(id))
              .filter((c): c is Course => !!c && !directPrereqs.find((d) => d.id === c.id))
              .map((c) => (
                <CourseChip key={c.id} course={c} color="#3b82f6" onClick={onNavigate} />
              ))}
          </Section>
        )}

        {/* Direct dependents */}
        <Section title="Materias que la requieren" count={directDependents.length}>
          {directDependents.length === 0 ? (
            <p style={emptyStyle}>Ninguna</p>
          ) : (
            directDependents.map((c) => (
              <CourseChip key={c.id} course={c} color="#f87171" onClick={onNavigate} />
            ))
          )}
        </Section>

        {/* All descendants */}
        {descendants.size > directDependents.length && (
          <Section title="Todos los dependientes" count={descendants.size}>
            {[...descendants]
              .map((id) => courseMap.get(id))
              .filter(
                (c): c is Course => !!c && !directDependents.find((d) => d.id === c.id),
              )
              .map((c) => (
                <CourseChip key={c.id} course={c} color="#ef4444" onClick={onNavigate} />
              ))}
          </Section>
        )}
      </div>
    </aside>
  );
}

// ── Small helper components ───────────────────────────────────────────────────

function Badge({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span
      style={{
        background: color,
        color: '#fff',
        fontSize: 10,
        fontWeight: 600,
        borderRadius: 4,
        padding: '2px 7px',
      }}
    >
      {children}
    </span>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div style={{ marginBottom: 14 }}>
      <p
        style={{
          margin: '0 0 5px',
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          color: '#64748b',
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        {title}
        <span
          style={{
            background: '#334155',
            borderRadius: 8,
            padding: '0 5px',
            color: '#94a3b8',
          }}
        >
          {count}
        </span>
      </p>
      {children}
    </div>
  );
}

function CourseChip({
  course,
  color,
  onClick,
}: {
  course: Course;
  color: string;
  onClick: (id: string) => void;
}) {
  const meta = AREA_META[course.area];
  return (
    <button
      onClick={() => onClick(course.id)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        width: '100%',
        background: '#0f172a',
        border: `1px solid ${color}44`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 5,
        cursor: 'pointer',
        padding: '4px 7px',
        marginBottom: 4,
        textAlign: 'left',
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 2,
          background: meta.bg,
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: 10, color: '#94a3b8', lineHeight: 1.3 }}>
        <span style={{ color: '#cbd5e1', fontWeight: 600, fontFamily: 'monospace' }}>
          {course.code}
        </span>{' '}
        — {course.name}
      </span>
    </button>
  );
}

const emptyStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 11,
  color: '#475569',
  fontStyle: 'italic',
};
