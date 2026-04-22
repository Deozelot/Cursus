import { X, Check } from 'lucide-react';
import Icon from '../ui/Icon';
import { courses as allCourses } from '../../data/courses';
import { AREA_META } from '../../types';
import type { Course } from '../../types';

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

export default function DetailPanel({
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
      <div
        style={{
          background: taken ? '#14532d' : meta.bg,
          padding: '12px 14px',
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
        <p style={{ margin: '0 0 2px', fontSize: 12, fontFamily: 'monospace', color: 'rgba(255,255,255,0.72)', fontWeight: 700 }}>
          {course.code}
        </p>
        <h2 style={{ margin: '0 24px 8px 0', fontSize: 17, fontWeight: 800, color: '#fff', lineHeight: 1.3, fontFamily: "'Space Grotesk', 'Manrope', sans-serif" }}>
          {course.name}
        </h2>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Badge>{course.credits} créditos</Badge>
          <Badge>Semestre {course.semester}</Badge>
          {course.isElective && <Badge>Electiva</Badge>}
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.72)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{meta.label}</p>
      </div>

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
    <span style={{ background: 'rgba(6, 18, 39, 0.34)', border: '1px solid rgba(255,255,255,0.24)', color: '#fff', fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 8px', letterSpacing: '0.03em' }}>
      {children}
    </span>
  );
}

function DetailSection({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-soft)', display: 'flex', justifyContent: 'space-between' }}>
        {title}
        <span style={{ background: 'rgba(7, 22, 42, 0.78)', border: '1px solid var(--border-main)', borderRadius: 999, padding: '0 7px', color: 'var(--text-soft)' }}>{count}</span>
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
        background: taken ? 'rgba(15, 68, 45, 0.52)' : 'rgba(7, 22, 42, 0.72)',
        border: `1px solid ${taken ? '#16a34a44' : `${color}44`}`,
        borderLeft: `3px solid ${taken ? '#16a34a' : color}`,
        borderRadius: 8, cursor: 'pointer', padding: '5px 8px', marginBottom: 4, textAlign: 'left',
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: 2, background: taken ? '#16a34a' : meta.bg, flexShrink: 0 }} />
      <span style={{ fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.3 }}>
        <span style={{ color: taken ? '#86efac' : '#cbd5e1', fontWeight: 600, fontFamily: 'monospace' }}>
          {course.code}
        </span>{' '}
        - {course.name}
        {taken && <Icon icon={Check} size={12} style={{ marginLeft: 4, color: '#86efac' }} />}
      </span>
    </button>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>{children}</p>;
}
