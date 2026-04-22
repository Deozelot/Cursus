import { AlertTriangle } from 'lucide-react';
import Icon from './Icon';
import { AREA_META } from '../../types';
import type { Course } from '../../types';
import type { ScheduledSemester } from '../../utils/scheduler';

interface PlanSemesterRowProps {
  sem: ScheduledSemester;
  courseMap: Map<string, Course>;
  violatingIds?: Set<string>;
}

// Colour palette matching CourseNode plan-sem badge colours.
const PLAN_SEM_COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#dc2626',
  '#d97706', '#16a34a', '#0891b2', '#7c3aed',
  '#4f46e5', '#0d9488', '#b45309', '#6d28d9',
];

export default function PlanSemesterRow({
  sem,
  courseMap,
  violatingIds = new Set(),
}: PlanSemesterRowProps) {
  const color = PLAN_SEM_COLORS[(sem.semester - 1) % PLAN_SEM_COLORS.length];
  const semViolations = sem.courses.filter((c) => violatingIds.has(c.id)).length;

  return (
    <div
      className="plan-semester-row"
      style={{
        padding: '7px 12px',
        borderBottom: '1px solid rgba(146, 188, 255, 0.2)',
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
        <span style={{ fontSize: 14, fontWeight: 700, color, fontFamily: "'Space Grotesk', 'Manrope', sans-serif" }}>
          Semestre {sem.semester}
        </span>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {semViolations > 0 && (
            <span style={{ fontSize: 13, color: '#ffb7b7', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 2 }}><Icon icon={AlertTriangle} size={12} />{semViolations}</span>
          )}
          <span
            style={{
              background: `${color}22`,
              border: `1px solid ${color}55`,
              borderRadius: 999,
              fontSize: 12,
              color,
              padding: '1px 7px',
              fontWeight: 700,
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
              marginBottom: 3,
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
            <span style={{ fontSize: 13, color: isViolating ? '#ffb7b7' : 'var(--text-soft)', lineHeight: 1.3 }}>
              <span style={{ color: isViolating ? '#fca5a5' : '#cbd5e1', fontFamily: 'monospace', fontWeight: 600 }}>
                {course.code}
              </span>{' '}
              <span style={{ color: 'var(--text-muted)' }}>·</span>{' '}
              {course.name}
            </span>
            <span style={{ fontSize: 12, color: isViolating ? '#ffb7b7' : 'var(--text-muted)', marginLeft: 'auto', flexShrink: 0 }}>
              {isViolating ? <Icon icon={AlertTriangle} size={12} /> : `${course.credits}cr`}
            </span>
          </div>
        );
      })}
    </div>
  );
}
