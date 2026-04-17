import { memo, useState } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import { AREA_META } from '../types';
import type { CourseFlowNode } from '../types';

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
  let boxShadow = '0 1px 4px rgba(0,0,0,0.35)';
  let opacity = dimmed ? 0.38 : 1;

  if (taken) {
    bg = '#14532d';
    borderStyle = '2px solid #16a34a';
    boxShadow = '0 0 0 1px #16a34a55';
    opacity = 0.9;
  } else if (current) {
    bg = '#1c3a6e';
    borderStyle = '2px solid #3b82f6';
    boxShadow = '0 0 0 1px #3b82f655';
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
    boxShadow = '0 0 0 2px rgba(255,255,255,0.18), 0 2px 8px rgba(0,0,0,0.5)';
  }

  const cursor = markMode ? 'crosshair' : dragDropMode && !taken && !current ? 'grab' : 'pointer';

  // Top-right badge: taken > current > planned semester > credit count
  let badgeText: string;
  let badgeBg: string;
  if (taken) {
    badgeText = '✓';
    badgeBg = '#16a34a';
  } else if (current) {
    badgeText = '►';
    badgeBg = '#2563eb';
  } else if (plannedSemester !== null) {
    badgeText = `S${plannedSemester}`;
    badgeBg = planSemColor(plannedSemester);
  } else {
    badgeText = `${course.credits} cr`;
    badgeBg = 'rgba(255,255,255,0.2)';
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
          background: bg,
          border: borderStyle,
          borderRadius: 7,
          cursor,
          boxShadow,
          opacity,
          transition: 'opacity 0.18s, box-shadow 0.18s',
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
              borderRadius: 6,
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
            borderBottom: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <span
            style={{
              color: taken ? '#86efac' : current ? '#93c5fd' : meta.text,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.02em',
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
              fontSize: 11,
              fontWeight: 700,
              borderRadius: 4,
              padding: '1px 6px',
              lineHeight: 1.4,
              marginLeft: 4,
              flexShrink: 0,
              minWidth: 28,
              textAlign: 'center',
            }}
          >
            {badgeText}
          </span>
        </div>

        {/* ── Course name ── */}
        <div
          style={{
            color: taken ? '#bbf7d0' : current ? '#bfdbfe' : meta.text,
            fontSize: 15,
            fontWeight: 500,
            lineHeight: 1.35,
            padding: '0 8px 5px',
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            opacity: (taken || current) ? 0.85 : 0.92,
          }}
        >
          {taken && (
            <span style={{ marginRight: 4, fontSize: 15 }}>✓</span>
          )}
          {current && (
            <span style={{ marginRight: 4, fontSize: 13 }}>►</span>
          )}
          <span>{course.name}</span>
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            background: violation
              ? 'rgba(239,68,68,0.25)'
              : taken
              ? 'rgba(22,163,74,0.3)'
              : current
              ? 'rgba(59,130,246,0.25)'
              : 'rgba(0,0,0,0.25)',
            padding: '3px 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ color: violation ? '#fca5a5' : taken ? '#86efac' : current ? '#93c5fd' : '#ffffffbb', fontSize: 12, lineHeight: 1 }}>
            {taken
              ? 'Tomada'
              : current
              ? 'En curso'
              : violation
              ? '⚠ prereq inválido'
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
