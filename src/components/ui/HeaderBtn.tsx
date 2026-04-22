import type { ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface HeaderBtnProps {
  children: ReactNode;
  onClick: () => void;
  variant?: Variant;
  disabled?: boolean;
  title?: string;
}

const VARIANT: Record<Variant, { bg: string; border: string; color: string }> = {
  primary:   { bg: 'rgba(7, 22, 42, 0.82)',      border: '#34d399', color: '#34d399' },
  secondary: { bg: 'rgba(167, 139, 250, 0.18)',   border: '#a78bfa', color: '#a78bfa' },
  ghost:     { bg: 'transparent',                 border: '#a78bfa', color: '#a78bfa' },
  danger:    { bg: 'transparent',                 border: '#f87171', color: '#f87171' },
};

export default function HeaderBtn({
  children,
  onClick,
  variant = 'primary',
  disabled = false,
  title,
}: HeaderBtnProps) {
  const v = VARIANT[variant];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="header-btn"
      style={{
        background: v.bg,
        border: `1px solid ${v.border}`,
        borderRadius: 9,
        color: v.color,
        fontSize: 14,
        fontWeight: 700,
        padding: '7px 11px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.42 : 1,
        transition: 'all 0.18s',
        whiteSpace: 'nowrap',
        display: 'flex',
        alignItems: 'center',
        gap: 5,
      }}
    >
      {children}
    </button>
  );
}
