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
      className={markMode !== 'none' ? 'app-header app-header--mark-mode' : 'app-header'}
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '8px 16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155',
        flexShrink: 0,
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      {isMobile && (
        <button
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Cerrar menu' : 'Abrir menu'}
          aria-expanded={sidebarOpen}
          className="header-btn"
          style={{
            background: 'none', border: '1px solid #334155', borderRadius: 6,
            color: '#e2e8f0', cursor: 'pointer', padding: '5px 8px',
            fontSize: 16, lineHeight: 1, flexShrink: 0,
          }}
        >
          {sidebarOpen ? 'X' : '☰'}
        </button>
      )}

      <div style={{ flexShrink: 0 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#f1f5f9', lineHeight: 1.2 }}>
          Cursus
        </h1>
        <p style={{ margin: '1px 0 0', fontSize: 16, color: '#94a3b8' }}>
          Ing. de Sistemas y Computacion · Uniandes · 2026-20
        </p>
      </div>

      <div style={{ flex: 1 }} />

      {markMode === 'none' && !hasPlan && !dragDropMode && !isMobile && (
        <p style={{ margin: 0, fontSize: 16, color: '#cbd5e1', flexShrink: 0 }}>
          Clic en nodo → muestra{' '}
          <span style={{ color: '#60a5fa' }}>prereqs</span> /{' '}
          <span style={{ color: '#f87171' }}>dependientes</span>
        </p>
      )}

      {markMode === 'taken' && !isMobile && (
        <p style={{ margin: 0, fontSize: 16, color: '#fbbf24', flexShrink: 0 }}>
          ✎ Haz clic en los cursos que ya tomaste
        </p>
      )}
      {markMode === 'current' && !isMobile && (
        <p style={{ margin: 0, fontSize: 16, color: '#60a5fa', flexShrink: 0 }}>
          ► Haz clic en los cursos que estas tomando ahora
        </p>
      )}

      {dragDropMode && !isMobile && (
        <p style={{ margin: 0, fontSize: 16, color: '#a78bfa', flexShrink: 0 }}>
          ✦ Arrastra materias entre semestres para reorganizar
          {violatingCount > 0 && (
            <span style={{ color: '#fb923c' }}>{' '}· ⚠ {violatingCount} con prereq invalido</span>
          )}
        </p>
      )}

      {displayPlan && !dragDropMode && !isMobile && (
        <p style={{ margin: 0, fontSize: 16, color: scheduleWarning ? '#fb923c' : '#34d399', flexShrink: 0 }}>
          {scheduleWarning
            ? `⚠ Plan parcial - ${displayPlan.unscheduled.length} materia${displayPlan.unscheduled.length > 1 ? 's' : ''} sin programar`
            : `✓ Plan generado - ${planStats!.semesters} sem · ${planStats!.totalCr} cr restantes`}
        </p>
      )}

      <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap', alignItems: 'center' }}>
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
          ✓ {markMode === 'taken' ? 'Salir' : `Tomadas${takenCount > 0 ? ` (${takenCount})` : ''}`}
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
          ► {markMode === 'current' ? 'Salir' : `En curso${currentCount > 0 ? ` (${currentCount})` : ''}`}
        </HeaderBtn>

        {takenCount > 0 && (
          <button
            onClick={onToggleHideTaken}
            role="switch"
            aria-checked={hideTaken}
            aria-label={hideTaken ? 'Mostrar materias tomadas en el grafo' : 'Ocultar materias tomadas del grafo'}
            className="toggle-btn"
            style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', flexShrink: 0, userSelect: 'none', background: 'none', border: 'none', padding: 0 }}
          >
            <div style={{
              width: 30, height: 17, borderRadius: 9, position: 'relative',
              background: hideTaken ? '#94a3b8' : '#334155',
              border: '1px solid #475569',
              transition: 'background 0.2s',
              flexShrink: 0,
            }}>
              <div style={{
                width: 13, height: 13, borderRadius: '50%', background: '#fff',
                position: 'absolute', top: 1,
                left: hideTaken ? 15 : 1,
                transition: 'left 0.2s',
              }} />
            </div>
            <span style={{ fontSize: 16, color: '#94a3b8', whiteSpace: 'nowrap' }}>Ocultar tomadas</span>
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
              color: '#94a3b8',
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
            aria-label="Maximo de creditos por semestre"
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (isNaN(parsed)) return;
              onMaxCreditsChange(Math.min(99, Math.max(1, parsed)));
            }}
            style={{
              width: 52,
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 6,
              color: '#e2e8f0',
              fontSize: 14,
              fontWeight: 600,
              padding: '6px 8px',
              textAlign: 'center',
              outline: 'none',
              transition: 'border 0.2s, box-shadow 0.2s',
            }}
            onFocus={(e) => {
              e.target.style.border = '1px solid #3b82f6';
              e.target.style.boxShadow = '0 0 0 2px rgba(59,130,246,0.3)';
            }}
          />
        </div>

        <HeaderBtn
          onClick={onGeneratePlan}
          active={false}
          color="#34d399"
          disabled={dragDropMode}
          title={`Genera el horario optimo (max ${maxCredits} cr/semestre)`}
        >
          📅 Generar plan
        </HeaderBtn>

        {hasPlan && !dragDropMode && (
          <HeaderBtn
            onClick={onEnterDragDrop}
            active={false}
            color="#a78bfa"
            title="Reorganiza el plan arrastrando materias entre semestres"
          >
            ✏ Editar plan
          </HeaderBtn>
        )}

        {dragDropMode && (
          <HeaderBtn
            onClick={onExitDragDrop}
            active={true}
            color="#a78bfa"
            title="Salir del modo de edicion"
          >
            ✓ Listo
          </HeaderBtn>
        )}

        {(takenCount > 0 || currentCount > 0 || hasPlan) && (
          <HeaderBtn
            onClick={onReset}
            active={false}
            color="#f87171"
            title="Limpiar todas las selecciones y el plan"
          >
            ✕ Reiniciar
          </HeaderBtn>
        )}
      </div>
    </header>
  );
}
