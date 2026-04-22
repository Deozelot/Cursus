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
        background: active ? `${color}22` : '#0f172a',
        border: `1px solid ${active ? color : '#334155'}`,
        borderRadius: 6,
        color: active ? color : '#94a3b8',
        fontSize: 16,
        fontWeight: 600,
        padding: '5px 10px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  );
}
