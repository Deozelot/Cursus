import { courses as allCourses } from '../../data/courses';
import { AREA_META, AREA_ORDER } from '../../types';
import type { AreaType, Course } from '../../types';
import type { PlanResult } from '../../utils/scheduler';
import SectionTitle from '../ui/SectionTitle';
import InfoRow from '../ui/InfoRow';
import PlanSemesterRow from '../ui/PlanSemesterRow';

interface SidebarProps {
  isMobile: boolean;
  isTablet: boolean;
  sidebarOpen: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchMatchIds: Set<string> | null;
  collapsedSections: Set<string>;
  onToggleSection: (id: string) => void;
  hiddenAreas: Set<AreaType>;
  onToggleArea: (area: AreaType) => void;
  dragDropMode: boolean;
  currentCount: number;
  currentStats: { count: number; credits: number };
  takenCount: number;
  takenStats: { count: number; credits: number };
  onGeneratePlan: () => void;
  displayPlan: PlanResult | null;
  scheduleWarning: string | null;
  planStats: { semesters: number; totalCr: number; remaining: number } | null;
  maxCredits: number;
  copyStatus: 'idle' | 'copied' | 'error';
  onCopyPlan: () => void;
  onExportPdf: () => void;
  courseMap: Map<string, Course>;
  violatingIds: Set<string>;
}

export default function Sidebar({
  isMobile,
  isTablet,
  sidebarOpen,
  searchQuery,
  onSearchChange,
  searchMatchIds,
  collapsedSections,
  onToggleSection,
  hiddenAreas,
  onToggleArea,
  dragDropMode,
  currentCount,
  currentStats,
  takenCount,
  takenStats,
  onGeneratePlan,
  displayPlan,
  scheduleWarning,
  planStats,
  maxCredits,
  copyStatus,
  onCopyPlan,
  onExportPdf,
  courseMap,
  violatingIds,
}: SidebarProps) {
  return (
    <aside
      style={
        isMobile
          ? {
              position: 'fixed',
              top: 0,
              left: 0,
              bottom: 0,
              width: 280,
              background: '#1e293b',
              borderRight: '1px solid #334155',
              overflowY: 'auto',
              flexShrink: 0,
              zIndex: 50,
              transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
              transition: 'transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            }
          : isTablet
          ? { width: 200, background: '#1e293b', borderRight: '1px solid #334155', overflowY: 'auto', flexShrink: 0 }
          : { width: 230, background: '#1e293b', borderRight: '1px solid #334155', overflowY: 'auto', flexShrink: 0 }
      }
    >
      <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155' }}>
        <input
          type="search"
          placeholder="Buscar materia…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Buscar materia por nombre o codigo"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            background: '#0f172a',
            border: `1px solid ${searchQuery ? '#60a5fa' : '#334155'}`,
            borderRadius: 6,
            color: '#e2e8f0',
            fontSize: 16,
            padding: '5px 8px',
            outline: 'none',
          }}
        />
        {searchMatchIds !== null && (
          <p style={{ margin: '4px 0 0', fontSize: 16, color: '#94a3b8' }}>
            {searchMatchIds.size} resultado{searchMatchIds.size !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid #334155' }}>
        <SectionTitle
          collapsed={collapsedSections.has('areas')}
          onToggle={() => onToggleSection('areas')}
        >
          Areas - clic para filtrar
        </SectionTitle>
        {!collapsedSections.has('areas') && AREA_ORDER.map((area) => {
          const meta = AREA_META[area];
          const hidden = hiddenAreas.has(area);
          return (
            <button
              key={area}
              onClick={() => onToggleArea(area)}
              className="area-filter-btn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                width: '100%',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '3px 0',
                opacity: hidden ? 0.3 : 1,
                transition: 'opacity 0.15s',
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: meta.bg,
                  flexShrink: 0,
                  border: `1px solid ${meta.border}`,
                }}
              />
              <span style={{ fontSize: 16, color: '#cbd5e1', textAlign: 'left', lineHeight: 1.3 }}>
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155' }}>
        <SectionTitle
          collapsed={collapsedSections.has('leyenda')}
          onToggle={() => onToggleSection('leyenda')}
        >
          Leyenda
        </SectionTitle>
        {!collapsedSections.has('leyenda') && (
          <>
            {[
              { color: '#fbbf24', border: '#b45309', label: 'Seleccionado' },
              { color: '#60a5fa', border: '#2563eb', label: 'Prerrequisito' },
              { color: '#f87171', border: '#dc2626', label: 'Dependiente' },
              { color: '#16a34a', border: '#15803d', label: 'Ya tomada' },
              { color: '#3b82f6', border: '#1d4ed8', label: 'En curso' },
            ].map(({ color, border, label }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: color, border: `1px solid ${border}`, flexShrink: 0 }} />
                <span style={{ fontSize: 16, color: '#94a3b8' }}>{label}</span>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
              <span style={{ width: 12, height: 12, border: '1.5px dashed #ffffffaa', borderRadius: 3, flexShrink: 0 }} />
              <span style={{ fontSize: 16, color: '#94a3b8' }}>Electiva</span>
            </div>
            {dragDropMode && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: '#ef4444', border: '1px solid #dc2626', flexShrink: 0 }} />
                <span style={{ fontSize: 16, color: '#fca5a5' }}>Prereq invalido</span>
              </div>
            )}
          </>
        )}
      </div>

      {currentCount > 0 && !displayPlan && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155', background: '#0d1e3a' }}>
          <SectionTitle
            color="#93c5fd"
            collapsed={collapsedSections.has('encurso')}
            onToggle={() => onToggleSection('encurso')}
          >
            En curso
          </SectionTitle>
          {!collapsedSections.has('encurso') && (
            <>
              <InfoRow label="Materias" value={`${currentStats.count}`} />
              <InfoRow label="Creditos" value={`${currentStats.credits}`} />
            </>
          )}
        </div>
      )}

      {takenCount > 0 && !displayPlan && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #334155', background: '#0f2b1a' }}>
          <SectionTitle
            color="#86efac"
            collapsed={collapsedSections.has('tomadas')}
            onToggle={() => onToggleSection('tomadas')}
          >
            Materias tomadas
          </SectionTitle>
          {!collapsedSections.has('tomadas') && (
            <>
              <InfoRow label="Materias" value={`${takenStats.count}`} />
              <InfoRow label="Creditos" value={`${takenStats.credits}`} />
              <InfoRow
                label="Por tomar"
                value={`${allCourses.length - takenStats.count - currentStats.count} materias`}
              />
              <button
                onClick={onGeneratePlan}
                className="generate-plan-btn"
                style={{
                  marginTop: 8,
                  width: '100%',
                  background: '#166534',
                  border: '1px solid #16a34a',
                  borderRadius: 6,
                  color: '#86efac',
                  fontSize: 16,
                  fontWeight: 600,
                  padding: '5px 0',
                  cursor: 'pointer',
                }}
              >
                📅 Generar plan optimo
              </button>
            </>
          )}
        </div>
      )}

      {displayPlan && (
        <div style={{ borderBottom: '1px solid #1e4027', background: '#0f2b1a' }}>
          <div style={{ padding: '8px 12px' }}>
            <SectionTitle
              color={scheduleWarning ? '#fb923c' : dragDropMode ? '#a78bfa' : '#34d399'}
              collapsed={collapsedSections.has('plan')}
              onToggle={() => onToggleSection('plan')}
            >
              {dragDropMode ? 'Plan - editando' : 'Plan generado'}
            </SectionTitle>
            {!collapsedSections.has('plan') && (
              <>
                <InfoRow label="Semestres" value={`${planStats!.semesters}`} />
                <InfoRow label="Creditos rest." value={`${planStats!.totalCr}`} />
                <InfoRow label="Materias rest." value={`${planStats!.remaining}`} />
                <InfoRow label="Max/semestre" value={`${maxCredits} cr`} />
                {dragDropMode && violatingIds.size > 0 && (
                  <div
                    role="alert"
                    style={{
                      marginTop: 8,
                      padding: '6px 8px',
                      background: '#450a0a',
                      border: '1px solid #b91c1c',
                      borderRadius: 5,
                      fontSize: 14,
                      color: '#fca5a5',
                      lineHeight: 1.4,
                    }}
                  >
                    ⚠ {violatingIds.size} materia{violatingIds.size > 1 ? 's' : ''} con prereq invalido
                  </div>
                )}
                {scheduleWarning && (
                  <div
                    role="alert"
                    style={{
                      marginTop: 8,
                      padding: '6px 8px',
                      background: '#450a0a',
                      border: '1px solid #b91c1c',
                      borderRadius: 5,
                      fontSize: 14,
                      color: '#fca5a5',
                      lineHeight: 1.4,
                    }}
                  >
                    ⚠ {scheduleWarning}
                  </div>
                )}
                <button
                  onClick={onCopyPlan}
                  style={{
                    marginTop: 8,
                    width: '100%',
                    background: copyStatus === 'copied' ? '#14532d' : '#0f172a',
                    border: `1px solid ${copyStatus === 'copied' ? '#16a34a' : copyStatus === 'error' ? '#f87171' : '#334155'}`,
                    borderRadius: 6,
                    color: copyStatus === 'copied' ? '#86efac' : copyStatus === 'error' ? '#f87171' : '#94a3b8',
                    fontSize: 16,
                    fontWeight: 600,
                    padding: '5px 0',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  {copyStatus === 'copied' ? '✓ Copiado' : copyStatus === 'error' ? '✕ Error al copiar' : '⎘ Copiar plan'}
                </button>
                <button
                  onClick={onExportPdf}
                  style={{
                    marginTop: 6,
                    width: '100%',
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: 6,
                    color: '#94a3b8',
                    fontSize: 16,
                    fontWeight: 600,
                    padding: '5px 0',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  ⬇ Exportar PDF
                </button>
              </>
            )}
          </div>
          {!collapsedSections.has('plan') && (
            <div style={{ padding: '0 0 6px' }}>
              {displayPlan.semesters.map((sem) => (
                <PlanSemesterRow key={sem.semester} sem={sem} courseMap={courseMap} violatingIds={violatingIds} />
              ))}
            </div>
          )}
        </div>
      )}

      {!displayPlan && (
        <div style={{ padding: '8px 12px' }}>
          <SectionTitle
            collapsed={collapsedSections.has('stats')}
            onToggle={() => onToggleSection('stats')}
          >
            Estadisticas
          </SectionTitle>
          {!collapsedSections.has('stats') && (
            <>
              <InfoRow label="Total materias" value={`${allCourses.length}`} />
              <InfoRow
                label="Obligatorias"
                value={`${allCourses.filter((c) => !c.isElective).length}`}
              />
              <InfoRow
                label="Total creditos"
                value={`${allCourses.reduce((s, c) => s + c.credits, 0)}`}
              />
            </>
          )}
        </div>
      )}
    </aside>
  );
}
