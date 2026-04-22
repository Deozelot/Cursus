import type { CSSProperties, ReactNode } from 'react';

interface SectionTitleProps {
  children: ReactNode;
  color?: string;
  collapsed?: boolean;
  onToggle?: () => void;
}

export default function SectionTitle({
  children,
  color = '#94a3b8',
  collapsed,
  onToggle,
}: SectionTitleProps) {
  const baseStyle: CSSProperties = {
    fontSize: 16,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color,
    paddingBottom: 4,
    borderBottom: '1px solid #1e3a52',
    margin: 0,
  };

  if (onToggle) {
    return (
      <button
        onClick={onToggle}
        style={{
          ...baseStyle,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          background: 'none',
          border: 'none',
          borderBottom: '1px solid #1e3a52',
          cursor: 'pointer',
          padding: '0 0 4px',
          marginBottom: collapsed ? 0 : 7,
          userSelect: 'none',
        }}
      >
        <span>{children}</span>
        <span style={{ fontSize: 12, opacity: 0.5, marginLeft: 4 }}>{collapsed ? '▶' : '▼'}</span>
      </button>
    );
  }

  return <p style={{ ...baseStyle, marginBottom: 7 }}>{children}</p>;
}
