import type { ReactNode } from 'react';

interface HeaderBtnProps {
  children: ReactNode;
  onClick: () => void;
  active: boolean;
  color: string;
  disabled?: boolean;
  title?: string;
}

export default function HeaderBtn({
  children,
  onClick,
  active,
  color,
  disabled = false,
  title,
}: HeaderBtnProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="header-btn"
      style={{
        background: active ? `${color}26` : 'rgba(7, 22, 42, 0.82)',
        border: `1px solid ${active ? color : 'var(--border-main)'}`,
        borderRadius: 9,
        color: active ? color : 'var(--text-soft)',
        fontSize: 14,
        fontWeight: 700,
        padding: '7px 11px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.42 : 1,
        transition: 'all 0.18s',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  );
}
