import { memo, useState } from 'react';
import { Check, Play } from 'lucide-react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import { AREA_META } from '../../types';
import type { CourseFlowNode } from '../../types';

// Palette of 12 distinct colours for planned-semester badges (cycles if > 12 semesters)
const PLAN_SEM_COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#dc2626',
  '#d97706', '#16a34a', '#0891b2', '#7c3aed',
  '#4f46e5', '#0d9488', '#b45309', '#6d28d9',
];

function planSemColor(n: number) {
  return PLAN_SEM_COLORS[(n - 1) % PLAN_SEM_COLORS.length];
}

function CourseNode({ data }: NodeProps<CourseFlowNode>) {
  const { course, highlight, dimmed, taken, current, markMode, plannedSemester, violation, dragDropMode, onSelect } = data;
  const meta = AREA_META[course.area];
  const [hovered, setHovered] = useState(false);

  // ── Visual state resolution ────────────────────────────────────────────────
  let bg = meta.bg;
  let borderStyle = `1.5px solid ${meta.border}`;
  let boxShadow = '0 10px 16px rgba(0,0,0,0.28)';
  let opacity = dimmed ? 0.55 : 1;
  let filterStyle = dimmed ? 'saturate(0.35)' : 'none';

  if (taken) {
    bg = '#155236';
    borderStyle = '2px solid #16a34a';
    boxShadow = '0 0 0 1px #16a34a55, 0 10px 16px rgba(0,0,0,0.26)';
    opacity = 0.9;
  } else if (current) {
    bg = '#1d3f74';
    borderStyle = '2px solid #56afff';
    boxShadow = '0 0 0 1px #56afff55, 0 10px 16px rgba(0,0,0,0.26)';
    opacity = 0.95;
  } else if (violation) {
    borderStyle = '2px solid #ef4444';
    boxShadow = '0 0 0 2px #ef444455, 0 0 12px 2px #ef444422';
  } else if (highlight === 'selected') {
    boxShadow = '0 0 0 3px #fbbf24, 0 0 18px 4px #fbbf2455';
  } else if (highlight === 'prereq') {
    boxShadow = '0 0 0 2.5px #60a5fa, 0 0 10px 2px #60a5fa55';
  } else if (highlight === 'dependent') {
    boxShadow = '0 0 0 2.5px #f87171, 0 0 10px 2px #f8717155';
  }

  if (course.isElective && !taken && !current && !violation) {
    borderStyle = '1.5px dashed #ffffffaa';
  }

  if (hovered && !highlight && !taken && !current && !violation) {
    boxShadow = '0 0 0 2px rgba(160,214,255,0.38), 0 12px 20px rgba(0,0,0,0.34)';
  }

  const cursor = markMode ? 'crosshair' : dragDropMode && !taken ? 'grab' : 'pointer';

  // Top-right badge: taken > current > planned semester > credit count
  let badgeText: string;
  let badgeBg: string;
  if (taken) {
    badgeText = '';
    badgeBg = '#16a34a';
  } else if (current) {
    badgeText = '';
    badgeBg = '#2f7ddd';
  } else if (plannedSemester !== null) {
    badgeText = `S${plannedSemester}`;
    badgeBg = planSemColor(plannedSemester);
  } else {
    badgeText = `${course.credits} cr`;
    badgeBg = 'rgba(221, 235, 255, 0.24)';
  }

  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#9ca3af', width: 8, height: 8, border: 'none' }}
      />

      <div
        onClick={() => onSelect(course.id)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          width: '100%',
          height: '100%',
          background: `linear-gradient(180deg, ${bg}, ${bg}dd)`,
          border: borderStyle,
          borderRadius: 10,
          cursor,
          boxShadow,
          opacity,
          filter: filterStyle,
          transition: 'opacity .18s, filter .18s, box-shadow .2s, transform .2s',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          userSelect: 'none',
          position: 'relative',
        }}
      >
        {/* Mark-mode hover ring indicator */}
        {markMode && !taken && !current && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 8,
              border: '2px dashed rgba(255,255,255,0.25)',
              pointerEvents: 'none',
            }}
          />
        )}

        {/* ── Header row: code + badge ── */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            padding: '6px 8px 4px',
            borderBottom: '1px solid rgba(219,233,255,0.2)',
          }}
        >
          <span
            style={{
              color: taken ? '#86efac' : current ? '#93c5fd' : meta.text,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.05em',
              lineHeight: 1.2,
              fontFamily: 'monospace',
              opacity: 0.95,
            }}
          >
            {course.code}
          </span>
          <span
            style={{
              background: badgeBg,
              color: '#fff',
              fontSize: 12,
              fontWeight: 700,
              borderRadius: 999,
              padding: '1px 7px',
              lineHeight: 1.4,
              marginLeft: 4,
              flexShrink: 0,
              minWidth: 28,
              textAlign: 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {taken ? <Check size={12} strokeWidth={2.5} /> : current ? <Play size={12} strokeWidth={2.25} /> : badgeText}
          </span>
        </div>

        {/* ── Course name ── */}
        <div
          style={{
            color: taken ? '#bbf7d0' : current ? '#bfdbfe' : meta.text,
            fontSize: 18,
            fontWeight: 600,
            lineHeight: 1.35,
            padding: '0 8px 5px',
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            opacity: (taken || current) ? 0.85 : 0.92,
            fontFamily: "'Manrope', 'Segoe UI', sans-serif",
          }}
        >
          <span>{course.name}</span>
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            background: violation
              ? 'rgba(239,68,68,0.25)'
              : taken
              ? 'rgba(22,163,74,0.26)'
              : current
              ? 'rgba(59,130,246,0.22)'
              : 'rgba(5,14,31,0.34)',
            padding: '3px 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ color: violation ? '#fca5a5' : taken ? '#86efac' : current ? '#93c5fd' : '#ffffffcc', fontSize: 12, lineHeight: 1 }}>
            {taken
              ? 'Tomada'
              : current
              ? 'En curso'
              : violation
              ? 'prereq inválido'
              : course.isElective
              ? 'Electiva'
              : `Sem. ${course.semester}`}
          </span>
          {!taken && !current && !violation && course.prerequisites.length > 0 && (
            <span style={{ color: '#ffffffbb', fontSize: 12 }}>
              {course.prerequisites.length} prereq
              {course.prerequisites.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{ background: '#9ca3af', width: 8, height: 8, border: 'none' }}
      />
    </>
  );
}

export default memo(CourseNode);
