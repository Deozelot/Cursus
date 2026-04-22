import { useRef, useState, useEffect } from 'react';
import { Settings, Sun, Moon } from 'lucide-react';
import Icon from '../ui/Icon';

interface SettingsPopoverProps {
  hideTaken: boolean;
  takenCount: number;
  onToggleHideTaken: () => void;
  maxCredits: number;
  onMaxCreditsChange: (value: number) => void;
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
}

export default function SettingsPopover({
  hideTaken,
  takenCount,
  onToggleHideTaken,
  maxCredits,
  onMaxCreditsChange,
  theme,
  onThemeChange,
}: SettingsPopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Configuración"
        aria-expanded={open}
        className="header-btn"
        style={{
          background: open ? 'rgba(146, 188, 255, 0.12)' : 'transparent',
          border: `1px solid ${open ? 'var(--border-strong)' : 'var(--border-main)'}`,
          borderRadius: 9,
          color: open ? 'var(--text-main)' : 'var(--text-soft)',
          cursor: 'pointer',
          padding: '7px 9px',
          display: 'flex',
          alignItems: 'center',
          transition: 'all 0.18s',
        }}
      >
        <Icon icon={Settings} size={14} />
      </button>

      {open && (
        <div className="settings-popover" role="menu" aria-label="Configuración">
          <p style={{ margin: '0 0 8px 4px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            Configuración
          </p>

          <div className="settings-popover-row">
            <label htmlFor="sp-max-credits" className="settings-popover-label">
              Máx cr/sem
            </label>
            <input
              id="sp-max-credits"
              type="number"
              value={maxCredits}
              min={4}
              max={24}
              step={1}
              inputMode="numeric"
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!isNaN(parsed)) onMaxCreditsChange(Math.min(99, Math.max(1, parsed)));
              }}
              style={{
                width: 56,
                background: 'rgba(7, 22, 42, 0.86)',
                border: '1px solid var(--border-main)',
                borderRadius: 8,
                color: 'var(--text-main)',
                fontSize: 14,
                fontWeight: 700,
                padding: '5px 8px',
                textAlign: 'center',
                outline: 'none',
                transition: 'border 0.2s',
              }}
              onFocus={(e) => {
                e.target.style.border = '1px solid var(--accent-cyan)';
              }}
              onBlur={(e) => {
                e.target.style.border = '1px solid var(--border-main)';
              }}
            />
          </div>

          {takenCount > 0 && (
            <div className="settings-popover-row">
              <label htmlFor="sp-hide-taken" className="settings-popover-label" style={{ cursor: 'pointer' }}>
                Ocultar tomadas
              </label>
              <button
                id="sp-hide-taken"
                onClick={onToggleHideTaken}
                role="switch"
                aria-checked={hideTaken}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', flexShrink: 0 }}
              >
                <div style={{
                  width: 32, height: 18, borderRadius: 10, position: 'relative',
                  background: hideTaken ? '#89b2ec' : 'rgba(99, 130, 176, 0.42)',
                  border: '1px solid rgba(146, 188, 255, 0.46)',
                  transition: 'background 0.2s',
                }}>
                  <div style={{
                    width: 14, height: 14, borderRadius: '50%', background: '#f8fcff',
                    position: 'absolute', top: 1,
                    left: hideTaken ? 16 : 1,
                    transition: 'left 0.2s',
                  }} />
                </div>
              </button>
            </div>
          )}

          {/* Theme toggle */}
          <div className="settings-popover-row">
            <span className="settings-popover-label">Tema</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                onClick={() => onThemeChange('dark')}
                aria-pressed={theme === 'dark'}
                title="Tema oscuro"
                style={{
                  background: theme === 'dark' ? 'rgba(146,188,255,0.18)' : 'transparent',
                  border: `1px solid ${theme === 'dark' ? 'var(--border-strong)' : 'var(--border-main)'}`,
                  borderRadius: 7,
                  color: theme === 'dark' ? 'var(--text-main)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px 7px',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'all 0.15s',
                }}
              >
                <Icon icon={Moon} size={13} />
              </button>
              <button
                onClick={() => onThemeChange('light')}
                aria-pressed={theme === 'light'}
                title="Tema claro"
                style={{
                  background: theme === 'light' ? 'rgba(146,188,255,0.18)' : 'transparent',
                  border: `1px solid ${theme === 'light' ? 'var(--border-strong)' : 'var(--border-main)'}`,
                  borderRadius: 7,
                  color: theme === 'light' ? 'var(--text-main)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px 7px',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'all 0.15s',
                }}
              >
                <Icon icon={Sun} size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
