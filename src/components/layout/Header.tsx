import { Menu, X, CalendarDays, Pencil, Check, AlertTriangle, Sparkles, Play } from 'lucide-react';
import Icon from '../ui/Icon';
import HeaderBtn from '../ui/HeaderBtn';
import SettingsPopover from './SettingsPopover';
import type { PlanResult } from '../../utils/scheduler';
import type { Curriculum } from '../../types';

type MarkModeType = 'none' | 'taken' | 'current';

interface HeaderProps {
  curricula: Curriculum[];
  curriculumId: string;
  onCurriculumChange: (id: string) => void;
  isMobile: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  markMode: MarkModeType;
  hasPlan: boolean;
  dragDropMode: boolean;
  violatingCount: number;
  displayPlan: PlanResult | null;
  scheduleWarning: string | null;
  planStats: { semesters: number; totalCr: number; remaining: number } | null;
  takenCount: number;
  currentCount: number;
  hideTaken: boolean;
  onToggleHideTaken: () => void;
  maxCredits: number;
  onMaxCreditsChange: (value: number) => void;
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
  onToggleMarkTaken: () => void;
  onToggleMarkCurrent: () => void;
  onGeneratePlan: () => void;
  onEnterDragDrop: () => void;
  onExitDragDrop: () => void;
  onReset: () => void;
}

export default function Header({
  curricula,
  curriculumId,
  onCurriculumChange,
  isMobile,
  sidebarOpen,
  onToggleSidebar,
  markMode,
  hasPlan,
  dragDropMode,
  violatingCount,
  displayPlan,
  scheduleWarning,
  planStats,
  takenCount,
  currentCount,
  hideTaken,
  onToggleHideTaken,
  maxCredits,
  onMaxCreditsChange,
  theme,
  onThemeChange,
  onToggleMarkTaken,
  onToggleMarkCurrent,
  onGeneratePlan,
  onEnterDragDrop,
  onExitDragDrop,
  onReset,
}: HeaderProps) {
  const hasStatus = markMode !== 'none' || dragDropMode || displayPlan;

  return (
    <header
      className={markMode !== 'none' ? 'app-header app-header--mark-mode glass-panel' : 'app-header glass-panel'}
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '8px 16px',
        flexShrink: 0,
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      {/* ── LEFT: hamburger + brand ── */}
      <div className="header-left">
        {isMobile && (
          <button
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={sidebarOpen}
            className="header-btn"
            style={{
              background: 'rgba(11, 31, 56, 0.8)',
              border: '1px solid var(--border-main)',
              borderRadius: 9,
              color: 'var(--text-main)',
              cursor: 'pointer',
              width: 40,
              height: 40,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {sidebarOpen ? <Icon icon={X} size={16} /> : <Icon icon={Menu} size={16} />}
          </button>
        )}

        <div style={{ flexShrink: 0 }}>
          <h1 style={{ margin: 0, fontSize: 23, fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1, fontFamily: "'Space Grotesk', 'Manrope', sans-serif", letterSpacing: '0.02em' }}>
            Cursus
          </h1>
          <p style={{ margin: '1px 0 0', fontSize: 14, color: 'var(--text-soft)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {!isMobile && <span>Ing. de Sistemas y Computación · Uniandes ·</span>}
            <select
              className="curriculum-select"
              value={curriculumId}
              onChange={(e) => onCurriculumChange(e.target.value)}
              aria-label="Plan de estudios"
              title={curricula.find((c) => c.id === curriculumId)?.description}
            >
              {curricula.map((c) => (
                <option key={c.id} value={c.id} title={c.description}>
                  {c.label}
                </option>
              ))}
            </select>
          </p>
        </div>
      </div>

      {/* ── CENTER: contextual status ── */}
      <div className="header-center">
        {hasStatus && !isMobile && (
          <>
            {markMode === 'taken' && (
              <p style={{ margin: 0, fontSize: 14, color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon icon={Pencil} size={14} /> Haz clic en los cursos que ya tomaste
              </p>
            )}
            {markMode === 'current' && (
              <p style={{ margin: 0, fontSize: 14, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon icon={Play} size={14} /> Haz clic en los cursos que estás tomando ahora
              </p>
            )}
            {dragDropMode && (
              <p style={{ margin: 0, fontSize: 14, color: '#92b9ff', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon icon={Sparkles} size={14} /> Arrastra materias entre semestres para reorganizar
                {violatingCount > 0 && (
                  <span style={{ color: '#ff9d67', display: 'flex', alignItems: 'center', gap: 4 }}>
                    · <Icon icon={AlertTriangle} size={13} /> {violatingCount} con prereq inválido
                  </span>
                )}
              </p>
            )}
            {displayPlan && !dragDropMode && (
              <p style={{ margin: 0, fontSize: 14, color: scheduleWarning ? '#ff9d67' : 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: 6 }}>
                {scheduleWarning
                  ? <><Icon icon={AlertTriangle} size={14} /> Plan parcial - {displayPlan.unscheduled.length} materia{displayPlan.unscheduled.length > 1 ? 's' : ''} sin programar</>
                  : <><Icon icon={Check} size={14} /> Plan generado - {planStats!.semesters} sem · {planStats!.totalCr} cr restantes</>}
              </p>
            )}
          </>
        )}
        {!hasStatus && !isMobile && (
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-soft)' }}>
            Clic en nodo → muestra{' '}
            <span style={{ color: 'var(--accent-cyan)' }}>prereqs</span> /{' '}
            <span style={{ color: 'var(--accent-red)' }}>dependientes</span>
          </p>
        )}
      </div>

      {/* ── RIGHT: actions ── */}
      <div className="header-right">
        {/* Segmented Marcar control */}
        {!dragDropMode && (
          <div className="header-segmented">
            <span className="header-segmented-label">Marcar:</span>
            <button
              className="header-segmented-btn"
              aria-pressed={markMode === 'taken'}
              onClick={onToggleMarkTaken}
              title={markMode === 'taken' ? `Marcando tomadas (${takenCount})` : takenCount > 0 ? `Tomadas: ${takenCount} (clic para editar)` : 'Marcar materias tomadas'}
              style={markMode === 'taken' ? { color: '#fbbf24', background: 'rgba(251,191,36,0.14)' } : undefined}
            >
              <Icon icon={Check} size={13} />
              {markMode === 'taken' ? 'Salir' : <>Tomadas{takenCount > 0 && <kbd>{takenCount}</kbd>}</>}
            </button>
            <button
              className="header-segmented-btn"
              aria-pressed={markMode === 'current'}
              onClick={onToggleMarkCurrent}
              title={markMode === 'current' ? `Marcando en curso (${currentCount})` : currentCount > 0 ? `En curso: ${currentCount} (clic para editar)` : 'Marcar materias del semestre actual'}
              style={markMode === 'current' ? { color: '#60a5fa', background: 'rgba(96,165,250,0.14)' } : undefined}
            >
              <Icon icon={Play} size={13} />
              {markMode === 'current' ? 'Salir' : <>En curso{currentCount > 0 && <kbd>{currentCount}</kbd>}</>}
            </button>
          </div>
        )}

        <SettingsPopover
          hideTaken={hideTaken}
          takenCount={takenCount}
          onToggleHideTaken={onToggleHideTaken}
          maxCredits={maxCredits}
          onMaxCreditsChange={onMaxCreditsChange}
          theme={theme}
          onThemeChange={onThemeChange}
        />

        <HeaderBtn
          onClick={onGeneratePlan}
          variant="primary"
          disabled={dragDropMode}
          title={`Genera el horario óptimo (máx ${maxCredits} cr/semestre)`}
        >
          <Icon icon={CalendarDays} size={13} /> Generar plan
        </HeaderBtn>

        {hasPlan && !dragDropMode && (
          <HeaderBtn
            onClick={onEnterDragDrop}
            variant="ghost"
            title="Reorganiza el plan arrastrando materias entre semestres"
          >
            <Icon icon={Pencil} size={13} /> Editar plan
          </HeaderBtn>
        )}

        {dragDropMode && (
          <HeaderBtn
            onClick={onExitDragDrop}
            variant="secondary"
            title="Salir del modo de edición"
          >
            <Icon icon={Check} size={13} /> Listo
          </HeaderBtn>
        )}

        {(takenCount > 0 || currentCount > 0 || hasPlan) && (
          <HeaderBtn
            onClick={onReset}
            variant="danger"
            title="Limpiar todas las selecciones y el plan"
          >
            <Icon icon={X} size={13} /> Reiniciar
          </HeaderBtn>
        )}
      </div>
    </header>
  );
}
