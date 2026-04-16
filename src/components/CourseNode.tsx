import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import { AREA_META } from '../types';
import type { CourseFlowNode } from '../types';

function CourseNode({ data }: NodeProps<CourseFlowNode>) {
  const { course, highlight, dimmed, onSelect } = data;
  const meta = AREA_META[course.area];

  // Determine visual state
  let bg = meta.bg;
  let border = meta.border;
  let ringStyle = '';
  let opacity = dimmed ? 0.3 : 1;

  if (highlight === 'selected') {
    ringStyle = '0 0 0 3px #fbbf24, 0 0 16px 4px #fbbf2466';
    opacity = 1;
  } else if (highlight === 'prereq') {
    ringStyle = '0 0 0 2.5px #60a5fa, 0 0 10px 2px #60a5fa55';
    opacity = 1;
    bg = meta.bg;
  } else if (highlight === 'dependent') {
    ringStyle = '0 0 0 2.5px #f87171, 0 0 10px 2px #f8717155';
    opacity = 1;
  }

  const boxShadow = ringStyle || (highlight === null && !dimmed ? '0 1px 4px rgba(0,0,0,0.35)' : 'none');

  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#9ca3af', width: 8, height: 8, border: 'none' }}
      />

      <div
        onClick={() => onSelect(course.id)}
        style={{
          width: '100%',
          height: '100%',
          background: bg,
          border: `1.5px solid ${border}`,
          borderRadius: 7,
          cursor: 'pointer',
          boxShadow,
          opacity,
          transition: 'opacity 0.2s, box-shadow 0.2s',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          userSelect: 'none',
          // Dashed border for elective courses
          ...(course.isElective
            ? { borderStyle: 'dashed', borderColor: '#ffffffaa', borderWidth: 1.5 }
            : {}),
        }}
      >
        {/* Header row: code + credits */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            padding: '5px 7px 2px',
          }}
        >
          <span
            style={{
              color: meta.text,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.02em',
              lineHeight: 1.2,
              opacity: 0.95,
              fontFamily: 'monospace',
            }}
          >
            {course.code}
          </span>
          <span
            style={{
              background: 'rgba(255,255,255,0.22)',
              color: meta.text,
              fontSize: 10,
              fontWeight: 700,
              borderRadius: 4,
              padding: '1px 5px',
              lineHeight: 1.4,
              marginLeft: 4,
              flexShrink: 0,
            }}
          >
            {course.credits}cr
          </span>
        </div>

        {/* Course name */}
        <div
          style={{
            color: meta.text,
            fontSize: 10.5,
            fontWeight: 500,
            lineHeight: 1.35,
            padding: '0 7px 5px',
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <span style={{ opacity: 0.92 }}>{course.name}</span>
        </div>

        {/* Footer: elective label or prereq count */}
        <div
          style={{
            background: 'rgba(0,0,0,0.25)',
            padding: '2px 7px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ color: '#ffffffbb', fontSize: 9, lineHeight: 1 }}>
            {course.isElective ? 'electiva' : `sem. ${course.semester}`}
          </span>
          {course.prerequisites.length > 0 && (
            <span style={{ color: '#ffffffbb', fontSize: 9 }}>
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
