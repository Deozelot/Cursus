import { Menu, X, CalendarDays, Pencil, Check, AlertTriangle, Sparkles, Play } from 'lucide-react';
import Icon from '../ui/Icon';
import HeaderBtn from '../ui/HeaderBtn';
import type { PlanResult } from '../../utils/scheduler';

type MarkModeType = 'none' | 'taken' | 'current';

interface HeaderProps {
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
  onToggleMarkTaken: () => void;
  onToggleMarkCurrent: () => void;
  onGeneratePlan: () => void;
  onEnterDragDrop: () => void;
  onExitDragDrop: () => void;
  onReset: () => void;
}

export default function Header({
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
  onToggleMarkTaken,
  onToggleMarkCurrent,
  onGeneratePlan,
  onEnterDragDrop,
  onExitDragDrop,
  onReset,
}: HeaderProps) {
  return (
    <header
      className={markMode !== 'none' ? 'app-header app-header--mark-mode glass-panel' : 'app-header glass-panel'}
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '8px 16px',
        flexShrink: 0,
        gap: 14,
        flexWrap: 'wrap',
      }}
    >
      {isMobile && (
        <button
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={sidebarOpen}
          className="header-btn"
          style={{
            background: 'rgba(11, 31, 56, 0.8)', border: '1px solid var(--border-main)', borderRadius: 9,
            color: 'var(--text-main)', cursor: 'pointer',
            width: 40, height: 40, padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, lineHeight: 1, flexShrink: 0,
          }}
        >
          {sidebarOpen ? <Icon icon={X} size={16} /> : <Icon icon={Menu} size={16} />}
        </button>
      )}

      <div style={{ flexShrink: 0 }}>
        <h1 style={{ margin: 0, fontSize: 23, fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1, fontFamily: "'Space Grotesk', 'Manrope', sans-serif", letterSpacing: '0.02em' }}>
          Cursus
        </h1>
        <p style={{ margin: '1px 0 0', fontSize: 14, color: 'var(--text-soft)' }}>
          Ing. de Sistemas y Computación · Uniandes · 2026-20
        </p>
      </div>

      <div style={{ flex: 1 }} />

      {markMode === 'none' && !hasPlan && !dragDropMode && !isMobile && (
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-soft)', flexShrink: 0 }}>
          Clic en nodo → muestra{' '}
          <span style={{ color: 'var(--accent-cyan)' }}>prereqs</span> /{' '}
          <span style={{ color: 'var(--accent-red)' }}>dependientes</span>
        </p>
      )}

      {markMode === 'taken' && !isMobile && (
        <p style={{ margin: 0, fontSize: 14, color: 'var(--accent-gold)', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon icon={Pencil} size={14} /> Haz clic en los cursos que ya tomaste
        </p>
      )}
      {markMode === 'current' && !isMobile && (
        <p style={{ margin: 0, fontSize: 14, color: 'var(--accent-cyan)', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon icon={Play} size={14} /> Haz clic en los cursos que estás tomando ahora
        </p>
      )}

      {dragDropMode && !isMobile && (
        <p style={{ margin: 0, fontSize: 14, color: '#92b9ff', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon icon={Sparkles} size={14} /> Arrastra materias entre semestres para reorganizar
          {violatingCount > 0 && (
            <span style={{ color: '#ff9d67', display: 'flex', alignItems: 'center', gap: 4 }}>
              {' '}· <Icon icon={AlertTriangle} size={13} /> {violatingCount} con prereq inválido
            </span>
          )}
        </p>
      )}

      {displayPlan && !dragDropMode && !isMobile && (
        <p style={{ margin: 0, fontSize: 14, color: scheduleWarning ? '#ff9d67' : 'var(--accent-green)', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          {scheduleWarning
            ? <><Icon icon={AlertTriangle} size={14} /> Plan parcial - {displayPlan.unscheduled.length} materia{displayPlan.unscheduled.length > 1 ? 's' : ''} sin programar</>
            : <><Icon icon={Check} size={14} /> Plan generado - {planStats!.semesters} sem · {planStats!.totalCr} cr restantes</>}
        </p>
      )}

      <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap', alignItems: 'center' }}>
        <HeaderBtn
          onClick={onToggleMarkTaken}
          active={markMode === 'taken'}
          color="#fbbf24"
          title={
            markMode === 'taken'
              ? `Marcando tomadas (${takenCount})`
              : takenCount > 0
              ? `Tomadas: ${takenCount} (clic para editar)`
              : 'Marcar materias tomadas'
          }
        >
          <Icon icon={Check} size={13} /> {markMode === 'taken' ? 'Salir' : `Tomadas${takenCount > 0 ? ` (${takenCount})` : ''}`}
        </HeaderBtn>

        <HeaderBtn
          onClick={onToggleMarkCurrent}
          active={markMode === 'current'}
          color="#60a5fa"
          title={
            markMode === 'current'
              ? `Marcando en curso (${currentCount})`
              : currentCount > 0
              ? `En curso: ${currentCount} (clic para editar)`
              : 'Marcar materias del semestre actual'
          }
        >
          <Icon icon={Play} size={13} /> {markMode === 'current' ? 'Salir' : `En curso${currentCount > 0 ? ` (${currentCount})` : ''}`}
        </HeaderBtn>

        {takenCount > 0 && (
          <button
            onClick={onToggleHideTaken}
            role="switch"
            aria-checked={hideTaken}
            aria-label={hideTaken ? 'Mostrar materias tomadas en el grafo' : 'Ocultar materias tomadas del grafo'}
            className="toggle-btn"
            style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', flexShrink: 0, userSelect: 'none', background: 'none', border: 'none', padding: 0 }}
          >
            <div style={{
              width: 30, height: 17, borderRadius: 9, position: 'relative',
              background: hideTaken ? '#89b2ec' : 'rgba(99, 130, 176, 0.42)',
              border: '1px solid rgba(146, 188, 255, 0.46)',
              transition: 'background 0.2s',
              flexShrink: 0,
            }}>
              <div style={{
                width: 13, height: 13, borderRadius: '50%', background: '#f8fcff',
                position: 'absolute', top: 1,
                left: hideTaken ? 15 : 1,
                transition: 'left 0.2s',
              }} />
            </div>
            <span style={{ fontSize: 14, color: 'var(--text-soft)', whiteSpace: 'nowrap' }}>Ocultar tomadas</span>
          </button>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <label
            htmlFor="max-credits-input"
            style={{
              fontSize: 14,
              color: 'var(--text-soft)',
              whiteSpace: 'nowrap',
              cursor: 'default',
            }}
          >
            Max cr/sem:
          </label>

          <input
            id="max-credits-input"
            type="number"
            value={maxCredits}
            min={4}
            max={24}
            step={1}
            inputMode="numeric"
            aria-label="Máximo de créditos por semestre"
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (isNaN(parsed)) return;
              onMaxCreditsChange(Math.min(99, Math.max(1, parsed)));
            }}
            style={{
              width: 52,
              background: 'rgba(7, 22, 42, 0.86)',
              border: '1px solid var(--border-main)',
              borderRadius: 9,
              color: 'var(--text-main)',
              fontSize: 14,
              fontWeight: 700,
              padding: '6px 8px',
              textAlign: 'center',
              outline: 'none',
              transition: 'border 0.2s, box-shadow 0.2s',
            }}
            onFocus={(e) => {
              e.target.style.border = '1px solid var(--accent-cyan)';
              e.target.style.boxShadow = '0 0 0 2px rgba(65,215,255,0.3)';
            }}
            onBlur={(e) => {
              e.target.style.border = '1px solid var(--border-main)';
              e.target.style.boxShadow = 'none';
            }}
          />
        </div>

        <HeaderBtn
          onClick={onGeneratePlan}
          active={false}
          color="#34d399"
          disabled={dragDropMode}
          title={`Genera el horario óptimo (máx ${maxCredits} cr/semestre)`}
        >
          <Icon icon={CalendarDays} size={13} /> Generar plan
        </HeaderBtn>

        {hasPlan && !dragDropMode && (
          <HeaderBtn
            onClick={onEnterDragDrop}
            active={false}
            color="#a78bfa"
            title="Reorganiza el plan arrastrando materias entre semestres"
          >
            <Icon icon={Pencil} size={13} /> Editar plan
          </HeaderBtn>
        )}

        {dragDropMode && (
          <HeaderBtn
            onClick={onExitDragDrop}
            active={true}
            color="#a78bfa"
            title="Salir del modo de edición"
          >
            <Icon icon={Check} size={13} /> Listo
          </HeaderBtn>
        )}

        {(takenCount > 0 || currentCount > 0 || hasPlan) && (
          <HeaderBtn
            onClick={onReset}
            active={false}
            color="#f87171"
            title="Limpiar todas las selecciones y el plan"
          >
            <Icon icon={X} size={13} /> Reiniciar
          </HeaderBtn>
        )}
      </div>
    </header>
  );
}
