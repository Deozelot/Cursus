import { CalendarDays, Copy, Download, Check, X, AlertTriangle } from 'lucide-react';
import Icon from '../ui/Icon';
import { useCurriculum } from '../../context/CurriculumContext';
import { AREA_META } from '../../types';
import { areasInUse, countedCourses, countedCredits, pendingCount } from '../../utils/curriculumUtils';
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
  onClearHiddenAreas: () => void;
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
  takenIds: Set<string>;
  currentIds: Set<string>;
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
  onClearHiddenAreas,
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
  takenIds,
  currentIds,
}: SidebarProps) {
  const { courses: allCourses } = useCurriculum();
  const areas = areasInUse(allCourses);
  const allAreasHidden = areas.every((a) => hiddenAreas.has(a));
  const hasProgress = currentCount > 0 || takenCount > 0;

  return (
    <aside
      className="sidebar glass-panel"
      style={
        isMobile
          ? {
              position: 'fixed',
              top: 0,
              left: 0,
              bottom: 0,
              width: 280,
              borderRight: '1px solid var(--border-main)',
              overflowY: 'auto',
              flexShrink: 0,
              zIndex: 50,
              transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
              transition: 'transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            }
          : isTablet
          ? { width: 200, borderRight: '1px solid var(--border-main)', overflowY: 'auto', flexShrink: 0 }
          : { width: 230, borderRight: '1px solid var(--border-main)', overflowY: 'auto', flexShrink: 0 }
      }
    >
      {/* ── Search (always at top) ── */}
      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-main)' }}>
        <input
          className="sidebar-search"
          type="search"
          placeholder="Buscar materia…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Buscar materia por nombre o código"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            border: `1px solid ${searchQuery ? 'var(--accent-cyan)' : 'var(--border-main)'}`,
            borderRadius: 9,
            fontSize: 14,
            padding: '8px 9px',
            outline: 'none',
          }}
        />
        {searchMatchIds !== null && searchMatchIds.size === 0 && (
          <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>0 resultados</p>
            <button
              onClick={() => onSearchChange('')}
              style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', fontSize: 12, cursor: 'pointer', padding: '2px 4px', fontWeight: 600 }}
            >
              Limpiar búsqueda
            </button>
          </div>
        )}
        {searchMatchIds !== null && searchMatchIds.size > 0 && (
          <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-soft)' }}>
            {searchMatchIds.size} resultado{searchMatchIds.size !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* ── Plan generado (when plan exists — top priority) ── */}
      {displayPlan && (
        <div className="sidebar-section-plan" style={{ borderBottom: '1px solid rgba(81, 161, 112, 0.45)' }}>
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
                <InfoRow label="Créditos rest." value={`${planStats!.totalCr}`} />
                <InfoRow label="Materias rest." value={`${planStats!.remaining}`} />
                <InfoRow label="Máx/semestre" value={`${maxCredits} cr`} />
                {dragDropMode && violatingIds.size > 0 && (
                  <div
                    role="alert"
                    style={{ marginTop: 8, padding: '7px 9px', background: '#450a0a', border: '1px solid #b91c1c', borderRadius: 7, fontSize: 13, color: '#ffb7b7', lineHeight: 1.4 }}
                  >
                    <Icon icon={AlertTriangle} size={13} style={{ marginRight: 4 }} /> {violatingIds.size} materia{violatingIds.size > 1 ? 's' : ''} con prereq inválido
                  </div>
                )}
                {displayPlan.skipped.length > 0 && (
                  <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.4 }}>
                    Alternativa no planeada: {displayPlan.skipped.map((c) => c.code).join(', ')} (se toma solo una del grupo)
                  </p>
                )}
                {scheduleWarning && (
                  <div
                    role="alert"
                    style={{ marginTop: 8, padding: '7px 9px', background: '#450a0a', border: '1px solid #b91c1c', borderRadius: 7, fontSize: 13, color: '#ffb7b7', lineHeight: 1.4 }}
                  >
                    <Icon icon={AlertTriangle} size={13} style={{ marginRight: 4 }} /> {scheduleWarning}
                  </div>
                )}
                <button
                  onClick={onCopyPlan}
                  style={{
                    marginTop: 8, width: '100%',
                    background: copyStatus === 'copied' ? '#14532d' : '#0f172a',
                    border: `1px solid ${copyStatus === 'copied' ? '#16a34a' : copyStatus === 'error' ? '#f87171' : '#334155'}`,
                    borderRadius: 9,
                    color: copyStatus === 'copied' ? '#86efac' : copyStatus === 'error' ? '#f87171' : '#94a3b8',
                    fontSize: 14, fontWeight: 600, padding: '7px 0', cursor: 'pointer', transition: 'all 0.2s',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  {copyStatus === 'copied' ? <><Icon icon={Check} size={13} /> Copiado</> : copyStatus === 'error' ? <><Icon icon={X} size={13} /> Error al copiar</> : <><Icon icon={Copy} size={13} /> Copiar plan</>}
                </button>
                <button
                  onClick={onExportPdf}
                  style={{
                    marginTop: 6, width: '100%',
                    background: 'rgba(7, 22, 42, 0.86)', border: '1px solid var(--border-main)', borderRadius: 9,
                    color: 'var(--text-soft)', fontSize: 14, fontWeight: 600, padding: '7px 0', cursor: 'pointer', transition: 'all 0.2s',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  <Icon icon={Download} size={13} /> Exportar PDF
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

      {/* ── Tu progreso (when plan: merged En curso + Tomadas; when no plan: separate sections) ── */}
      {displayPlan ? (
        hasProgress && (
          <div className="sidebar-section-progress" style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-main)' }}>
            <SectionTitle
              color="var(--accent-cyan)"
              collapsed={collapsedSections.has('progreso')}
              onToggle={() => onToggleSection('progreso')}
            >
              Tu progreso
            </SectionTitle>
            {!collapsedSections.has('progreso') && (
              <>
                {currentCount > 0 && (
                  <>
                    <p style={{ margin: '4px 0 2px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93c5fd' }}>En curso</p>
                    <InfoRow label="Materias" value={`${currentStats.count}`} />
                    <InfoRow label="Créditos" value={`${currentStats.credits}`} />
                  </>
                )}
                {takenCount > 0 && (
                  <>
                    <p style={{ margin: '6px 0 2px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#86efac' }}>Tomadas</p>
                    <InfoRow label="Materias" value={`${takenStats.count}`} />
                    <InfoRow label="Créditos" value={`${takenStats.credits}`} />
                  </>
                )}
              </>
            )}
          </div>
        )
      ) : (
        <>
          {/* No plan: Filtros first */}
          <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid var(--border-main)' }}>
            <SectionTitle
              collapsed={collapsedSections.has('areas')}
              onToggle={() => onToggleSection('areas')}
            >
              Áreas - clic para filtrar
            </SectionTitle>
            {!collapsedSections.has('areas') && (
            <>
              {allAreasHidden && (
                <div style={{ margin: '6px 0', padding: '7px 9px', background: 'rgba(248,191,88,0.08)', border: '1px solid rgba(248,191,88,0.3)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#f8bf58' }}>Todas las áreas están ocultas</span>
                  <button
                    onClick={onClearHiddenAreas}
                    style={{ background: 'none', border: 'none', color: '#f8bf58', fontSize: 12, cursor: 'pointer', fontWeight: 700, padding: '2px 4px', whiteSpace: 'nowrap' }}
                  >
                    Mostrar todas
                  </button>
                </div>
              )}
              {areas.map((area) => {
                const meta = AREA_META[area];
                const hidden = hiddenAreas.has(area);
                return (
                  <button
                    key={area}
                    onClick={() => onToggleArea(area)}
                    className="area-filter-btn"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 7, width: '100%',
                      background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px',
                      opacity: hidden ? 0.3 : 1, transition: 'opacity 0.15s',
                    }}
                  >
                    <span style={{ width: 14, height: 14, borderRadius: 4, background: meta.bg, flexShrink: 0, border: `1px solid ${meta.border}` }} />
                    <span style={{ fontSize: 14, color: 'var(--text-main)', textAlign: 'left', lineHeight: 1.3 }}>{meta.label}</span>
                  </button>
                );
              })}
            </>
          )}
          </div>

          {/* No plan: Progreso */}
          {currentCount > 0 && (
            <div className="sidebar-section-accent-blue" style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-main)' }}>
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
                  <InfoRow label="Créditos" value={`${currentStats.credits}`} />
                </>
              )}
            </div>
          )}

          {takenCount > 0 && (
            <div className="sidebar-section-accent-green" style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-main)' }}>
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
                  <InfoRow label="Créditos" value={`${takenStats.credits}`} />
                  <InfoRow
                    label="Por tomar"
                    value={`${pendingCount(allCourses, new Set([...takenIds, ...currentIds]))} materias`}
                  />
                  <button
                    onClick={onGeneratePlan}
                    className="generate-plan-btn"
                    style={{
                      marginTop: 8, width: '100%', background: '#145f3d', border: '1px solid #2ca86d',
                      borderRadius: 9, color: '#b7ffd7', fontSize: 14, fontWeight: 600,
                      padding: '7px 0', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}
                  >
                    <Icon icon={CalendarDays} size={14} /> Generar plan óptimo
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* ── Filtros (when plan exists, moved below progreso) ── */}
      {displayPlan && (
        <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid var(--border-main)' }}>
          <SectionTitle
            collapsed={collapsedSections.has('areas')}
            onToggle={() => onToggleSection('areas')}
          >
            Áreas - clic para filtrar
          </SectionTitle>
          {!collapsedSections.has('areas') && (
            <>
              {allAreasHidden && (
                <div style={{ margin: '6px 0', padding: '7px 9px', background: 'rgba(248,191,88,0.08)', border: '1px solid rgba(248,191,88,0.3)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#f8bf58' }}>Todas las áreas están ocultas</span>
                  <button
                    onClick={onClearHiddenAreas}
                    style={{ background: 'none', border: 'none', color: '#f8bf58', fontSize: 12, cursor: 'pointer', fontWeight: 700, padding: '2px 4px', whiteSpace: 'nowrap' }}
                  >
                    Mostrar todas
                  </button>
                </div>
              )}
              {areas.map((area) => {
                const meta = AREA_META[area];
                const hidden = hiddenAreas.has(area);
                return (
                  <button
                    key={area}
                    onClick={() => onToggleArea(area)}
                    className="area-filter-btn"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 7, width: '100%',
                      background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px',
                      opacity: hidden ? 0.3 : 1, transition: 'opacity 0.15s',
                    }}
                  >
                    <span style={{ width: 14, height: 14, borderRadius: 4, background: meta.bg, flexShrink: 0, border: `1px solid ${meta.border}` }} />
                    <span style={{ fontSize: 14, color: 'var(--text-main)', textAlign: 'left', lineHeight: 1.3 }}>{meta.label}</span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* ── Leyenda (both states — default collapsed) ── */}
      <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-main)' }}>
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
                <span style={{ fontSize: 14, color: 'var(--text-soft)' }}>{label}</span>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
              <span style={{ width: 12, height: 12, border: '1.5px dashed #ffffffaa', borderRadius: 3, flexShrink: 0 }} />
              <span style={{ fontSize: 14, color: 'var(--text-soft)' }}>Electiva</span>
            </div>
            {allCourses.some((c) => c.corequisites?.length) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
                <span style={{ width: 12, borderTop: '2px dashed #9ca3af', flexShrink: 0 }} />
                <span style={{ fontSize: 14, color: 'var(--text-soft)' }}>Correquisito</span>
              </div>
            )}
            {dragDropMode && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: '#ef4444', border: '1px solid #dc2626', flexShrink: 0 }} />
                <span style={{ fontSize: 14, color: '#ffafaf' }}>Prereq inválido</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Estadísticas (both states — default collapsed) ── */}
      <div style={{ padding: '8px 12px' }}>
        <SectionTitle
          collapsed={collapsedSections.has('stats')}
          onToggle={() => onToggleSection('stats')}
        >
          Estadísticas
        </SectionTitle>
        {!collapsedSections.has('stats') && (
          <>
            <InfoRow label="Total materias" value={`${countedCourses(allCourses)}`} />
            <InfoRow label="Obligatorias" value={`${countedCourses(allCourses.filter((c) => !c.isElective))}`} />
            <InfoRow label="Total créditos" value={`${countedCredits(allCourses)}`} />
          </>
        )}
      </div>
    </aside>
  );
}
