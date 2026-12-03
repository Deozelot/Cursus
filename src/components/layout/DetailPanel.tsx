import { X, Check } from 'lucide-react';
import Icon from '../ui/Icon';
import { useCurriculum } from '../../context/CurriculumContext';
import TransitionSection from './TransitionSection';
import { AREA_META } from '../../types';
import type { Course } from '../../types';

interface DetailPanelProps {
  course: Course;
  ancestors: Set<string>;
  descendants: Set<string>;
  takenIds: Set<string>;
  currentIds: Set<string>;
  /** Old-plan course id → new-plan course id it was completed with (transition rules). */
  satisfiedVia: Map<string, string>;
  onSatisfyVia: (oldId: string, newId: string | null) => void;
  courseMap: Map<string, Course>;
  onClose: () => void;
  onNavigate: (id: string) => void;
  isMobile?: boolean;
}

export default function DetailPanel({
  course,
  ancestors,
  descendants,
  takenIds,
  currentIds,
  satisfiedVia,
  onSatisfyVia,
  courseMap,
  onClose,
  onNavigate,
  isMobile = false,
}: DetailPanelProps) {
  const { id: curriculumId, courses: allCourses } = useCurriculum();
  const meta = AREA_META[course.area];
  const taken = takenIds.has(course.id);

  const coreqs = new Set(course.corequisites ?? []);
  const directPrereqs = new Set([...course.prerequisites, ...coreqs]);
  const directDependents = new Set(
    allCourses
      .filter((c) => c.prerequisites.includes(course.id) || (c.corequisites ?? []).includes(course.id))
      .map((c) => c.id),
  );
  const alternatives = course.choiceGroup
    ? allCourses.filter((c) => c.choiceGroup === course.choiceGroup && c.id !== course.id)
    : [];

  const prereqCourses = [...ancestors]
    .map((id) => courseMap.get(id))
    .filter((c): c is Course => !!c)
    .sort((a, b) => (directPrereqs.has(b.id) ? 1 : 0) - (directPrereqs.has(a.id) ? 1 : 0));

  const dependentCourses = [...descendants]
    .map((id) => courseMap.get(id))
    .filter((c): c is Course => !!c)
    .sort((a, b) => (directDependents.has(b.id) ? 1 : 0) - (directDependents.has(a.id) ? 1 : 0));

  return (
    <aside
      className="detail-panel glass-panel"
      style={
        isMobile
          ? {
              position: 'fixed',
              left: 0,
              right: 0,
              bottom: 0,
              height: '55vh',
              maxHeight: '55vh',
              borderTop: '1px solid var(--border-main)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              zIndex: 51,
            }
          : {
              width: 270,
              borderLeft: '1px solid var(--border-main)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              flexShrink: 0,
            }
      }
    >
      {/* ── Header band — neutral with category left stripe ── */}
      <div
        style={{
          background: taken ? 'rgba(15, 58, 32, 0.94)' : 'rgba(12, 28, 56, 0.92)',
          padding: '12px 14px',
          borderBottom: '1px solid var(--border-main)',
          borderLeft: `4px solid ${taken ? '#16a34a' : meta.border}`,
          position: 'relative',
        }}
      >
        <button
          onClick={onClose}
          aria-label="Cerrar panel"
          className="close-btn"
          style={{
            position: 'absolute', top: 8, right: 10,
            background: 'rgba(2,8,18,0.38)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '50%',
            color: '#fff', cursor: 'pointer',
            width: isMobile ? 40 : 32, height: isMobile ? 40 : 32,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, lineHeight: 1,
          }}
        >
          <Icon icon={X} size={14} />
        </button>
        {taken && (
          <span style={{ fontSize: 12, color: '#d2ffe6', fontWeight: 700, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 4, letterSpacing: '0.06em' }}>
            <Icon icon={Check} size={12} /> TOMADA
          </span>
        )}
        <p style={{ margin: '0 0 2px', fontSize: 12, fontFamily: 'monospace', color: meta.border, fontWeight: 700 }}>
          {course.code}
        </p>
        <h2 style={{ margin: '0 24px 8px 0', fontSize: 17, fontWeight: 800, color: '#fff', lineHeight: 1.3, fontFamily: "'Space Grotesk', 'Manrope', sans-serif" }}>
          {course.name}
        </h2>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Badge>{course.credits} créditos</Badge>
          <Badge>Semestre {course.semester}</Badge>
          {course.isElective && <Badge>Electiva</Badge>}
          {course.choiceGroup && <Badge>Elegir una</Badge>}
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 11, color: meta.border, letterSpacing: '0.06em', textTransform: 'uppercase', opacity: 0.85 }}>{meta.label}</p>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
        {course.notes && (
          <p style={{ margin: '0 0 12px', padding: '7px 9px', fontSize: 13, lineHeight: 1.45, color: 'var(--text-soft)', background: 'rgba(146,188,255,0.08)', border: '1px solid var(--border-main)', borderRadius: 8 }}>
            {course.notes}
          </p>
        )}

        {/* ── Alternativas (choice group) ── */}
        {alternatives.length > 0 && (
          <DetailSection title="Alternativa" count={alternatives.length} accentColor="#fbbf24">
            {alternatives.map((c) => (
              <CourseChip
                key={c.id}
                course={c}
                accentColor="#fbbf24"
                taken={takenIds.has(c.id)}
                tag="o bien"
                onClick={onNavigate}
              />
            ))}
          </DetailSection>
        )}

        <TransitionSection
          course={course}
          curriculumId={curriculumId}
          takenIds={takenIds}
          currentIds={currentIds}
          satisfiedVia={satisfiedVia}
          onSatisfyVia={onSatisfyVia}
        />

        {/* ── Prerrequisitos (all ancestors, direct ones flagged) ── */}
        <DetailSection title="Prerrequisitos" count={prereqCourses.length} accentColor="#60a5fa">
          {prereqCourses.length === 0
            ? <Muted>Ninguno</Muted>
            : prereqCourses.map((c) => (
                <CourseChip
                  key={c.id}
                  course={c}
                  accentColor="#60a5fa"
                  taken={takenIds.has(c.id)}
                  tag={coreqs.has(c.id) ? 'correquisito' : directPrereqs.has(c.id) ? 'directo' : undefined}
                  onClick={onNavigate}
                />
              ))}
        </DetailSection>

        {/* ── Dependientes (all descendants, direct ones flagged) ── */}
        <DetailSection title="Dependientes" count={dependentCourses.length} accentColor="#f87171">
          {dependentCourses.length === 0
            ? <Muted>Ninguna</Muted>
            : dependentCourses.map((c) => (
                <CourseChip
                  key={c.id}
                  course={c}
                  accentColor="#f87171"
                  taken={takenIds.has(c.id)}
                  tag={directDependents.has(c.id) ? 'directo' : undefined}
                  onClick={onNavigate}
                />
              ))}
        </DetailSection>
      </div>
    </aside>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ background: 'rgba(6, 18, 39, 0.34)', border: '1px solid rgba(255,255,255,0.24)', color: '#fff', fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 8px', letterSpacing: '0.03em' }}>
      {children}
    </span>
  );
}

function DetailSection({ title, count, accentColor, children }: { title: string; count: number; accentColor: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {title}
        <span style={{ background: `${accentColor}18`, border: `1px solid ${accentColor}44`, borderRadius: 999, padding: '0 7px', color: accentColor, fontSize: 12 }}>{count}</span>
      </p>
      {children}
    </div>
  );
}

function CourseChip({ course, accentColor, taken, tag, onClick }: { course: Course; accentColor: string; taken: boolean; tag?: string; onClick: (id: string) => void }) {
  const meta = AREA_META[course.area];
  return (
    <button
      onClick={() => onClick(course.id)}
      className={taken ? 'course-chip-btn course-chip-btn--taken' : 'course-chip-btn'}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: 8, width: '100%',
        background: taken ? 'rgba(15, 68, 45, 0.52)' : 'rgba(7, 22, 42, 0.72)',
        border: `1px solid ${taken ? '#16a34a44' : 'rgba(137,178,236,0.18)'}`,
        borderLeft: `3px solid ${taken ? '#16a34a' : meta.bg}`,
        borderRadius: 8, cursor: 'pointer', padding: '5px 8px', marginBottom: 4, textAlign: 'left',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 1 }}>
          <span style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 700, color: taken ? '#86efac' : 'var(--text-main)' }}>
            {course.code}
          </span>
          {tag && (
            <span style={{ fontSize: 10, fontWeight: 700, background: `${accentColor}1a`, border: `1px solid ${accentColor}44`, borderRadius: 4, padding: '0 4px', color: accentColor, letterSpacing: '0.04em', lineHeight: 1.5 }}>
              {tag}
            </span>
          )}
          {taken && <Icon icon={Check} size={11} style={{ color: '#86efac', flexShrink: 0 }} />}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {course.name}
        </div>
      </div>
    </button>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>{children}</p>;
}
