import type { CSSProperties, ReactNode } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';

interface SectionTitleProps {
  children: ReactNode;
  color?: string;
  level?: 'primary' | 'secondary';
  collapsed?: boolean;
  onToggle?: () => void;
}

export default function SectionTitle({
  children,
  color,
  level = 'primary',
  collapsed,
  onToggle,
}: SectionTitleProps) {
  const isPrimary = level === 'primary';
  const resolvedColor = color ?? (isPrimary ? '#94a3b8' : 'var(--text-muted)');

  const baseStyle: CSSProperties = {
    fontSize: isPrimary ? 12 : 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    color: resolvedColor,
    paddingBottom: 5,
    borderBottom: `${isPrimary ? 2 : 1}px solid var(--border-main)`,
    margin: 0,
  };

  if (onToggle) {
    return (
      <button
        onClick={onToggle}
        className="section-title"
        style={{
          ...baseStyle,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          background: 'none',
          border: 'none',
          borderBottom: `${isPrimary ? 2 : 1}px solid var(--border-main)`,
          cursor: 'pointer',
          padding: '0 0 5px',
          marginBottom: collapsed ? 0 : 7,
          userSelect: 'none',
        }}
      >
        <span>{children}</span>
        {collapsed
          ? <ChevronRight size={12} strokeWidth={2.25} style={{ opacity: 0.6, marginLeft: 6, flexShrink: 0 }} />
          : <ChevronDown size={12} strokeWidth={2.25} style={{ opacity: 0.6, marginLeft: 6, flexShrink: 0 }} />}
      </button>
    );
  }

  return <p className="section-title" style={{ ...baseStyle, marginBottom: 7 }}>{children}</p>;
}
