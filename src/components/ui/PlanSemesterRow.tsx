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
