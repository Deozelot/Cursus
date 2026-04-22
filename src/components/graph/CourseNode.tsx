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
  // taken/current keep solid coloured fills; all other states use neutral surface
  const isNeutral = !taken && !current;

  let bgGradient = isNeutral
    ? 'linear-gradient(180deg, #0f2038, #0a1628)'
    : taken
    ? 'linear-gradient(180deg, #155236, #155236dd)'
    : 'linear-gradient(180deg, #1d3f74, #1d3f74dd)';

  let borderStyle = isNeutral
    ? '1px solid rgba(255,255,255,0.08)'
    : taken
    ? '2px solid #16a34a'
    : '2px solid #56afff';

  let boxShadow = isNeutral
    ? '0 10px 16px rgba(0,0,0,0.28)'
    : taken
    ? '0 0 0 1px #16a34a55, 0 10px 16px rgba(0,0,0,0.26)'
    : '0 0 0 1px #56afff55, 0 10px 16px rgba(0,0,0,0.26)';

  let opacity = dimmed ? 0.55 : isNeutral ? 1 : taken ? 0.9 : 0.95;
  const filterStyle = dimmed ? 'saturate(0.35)' : 'none';

  if (violation && isNeutral) {
    borderStyle = '2px solid #ef4444';
    boxShadow = '0 0 0 2px #ef444455, 0 0 12px 2px #ef444422';
  } else if (highlight === 'selected') {
    boxShadow = '0 0 0 3px #fbbf24, 0 0 18px 4px #fbbf2455';
  } else if (highlight === 'prereq') {
    boxShadow = '0 0 0 2.5px #60a5fa, 0 0 10px 2px #60a5fa55';
  } else if (highlight === 'dependent') {
    boxShadow = '0 0 0 2.5px #f87171, 0 0 10px 2px #f8717155';
  }

  if (course.isElective && isNeutral && !violation) {
    borderStyle = '1.5px dashed rgba(255,255,255,0.28)';
  }

  if (hovered && !highlight && isNeutral && !violation) {
    boxShadow = '0 0 0 2px rgba(160,214,255,0.38), 0 12px 20px rgba(0,0,0,0.34)';
  }

  const cursor = markMode ? 'crosshair' : dragDropMode && !taken ? 'grab' : 'pointer';

  // Top-right badge
  let badgeText: string;
  let badgeBg: string;
  let badgeBorder: string | undefined;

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
    badgeBg = `${meta.bg}33`;
    badgeBorder = meta.border;
  }

  const leftPad = isNeutral ? 13 : 8;

  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#9ca3af', width: 8, height: 8, border: 'none' }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(course.id)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(course.id); } }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          width: '100%',
          height: '100%',
          background: bgGradient,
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
        {/* 5px left category stripe — only for neutral cards */}
        {isNeutral && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 5,
              background: meta.bg,
              borderRadius: '10px 0 0 10px',
              pointerEvents: 'none',
            }}
          />
        )}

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
            padding: `6px 8px 4px ${leftPad}px`,
            borderBottom: '1px solid rgba(219,233,255,0.12)',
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
              border: badgeBorder ? `1px solid ${badgeBorder}` : undefined,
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
            padding: `0 8px 5px ${leftPad}px`,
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
            padding: `3px 8px 3px ${leftPad}px`,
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
          {/* Area label for neutral cards (replaces prereq count) */}
          {isNeutral && !violation && (
            <span
              style={{
                color: meta.bg,
                fontSize: 11,
                opacity: 0.8,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '56%',
                textAlign: 'right',
              }}
            >
              {meta.label}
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
