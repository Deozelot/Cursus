import { ArrowLeftRight, Check, Undo2 } from 'lucide-react';
import Icon from '../ui/Icon';
import type { Course } from '../../types';
import { getCurriculum } from '../../data/curricula';
import {
  GENERAL_RULES,
  INFRA_EQUIVALENCES,
  INFRA_INTERPRETATION_NOTE,
  NEW_PLAN_ID,
  OLD_EP,
  OLD_PLAN_ID,
  UNCHANGED_COURSES,
} from '../../data/transition';
import type { Equivalence } from '../../data/transition';
import { activeInfraScenario, newOptionsForOld, oldTargetsForNew } from '../../utils/transition';

const ACCENT = '#c084fc';

interface TransitionSectionProps {
  course: Course;
  curriculumId: string;
  takenIds: Set<string>;
  currentIds: Set<string>;
  /** Old-plan course id → new-plan course id it was completed with. */
  satisfiedVia: Map<string, string>;
  onSatisfyVia: (oldId: string, newId: string | null) => void;
}

/**
 * "Reglas de transición" block of the detail panel.
 * Plan 2024: which new courses count as this course, with an action to mark it
 * completed through one of them. Plan 2026-20: what this course counts as in 2024.
 */
export default function TransitionSection(props: TransitionSectionProps) {
  if (props.curriculumId === OLD_PLAN_ID) return <OldPlanView {...props} />;
  if (props.curriculumId === NEW_PLAN_ID) return <NewPlanView course={props.course} />;
  return null;
}

// ── Plan 2024 (old) ─────────────────────────────────────────────────────────

function OldPlanView({ course, takenIds, currentIds, satisfiedVia, onSatisfyVia }: TransitionSectionProps) {
  const newCourses = courseLookup(NEW_PLAN_ID);
  const oldCourses = courseLookup(OLD_PLAN_ID);

  // Scenario depends on OLD infrastructure courses actually taken — not on the
  // ones completed through a new course, or the scenario would shift under them.
  const seenOld = new Set([...takenIds, ...currentIds].filter((id) => !satisfiedVia.has(id)));
  const scenario = activeInfraScenario(seenOld);
  const options = newOptionsForOld(course, scenario);
  const isInfra = INFRA_EQUIVALENCES.some((eq) => eq.oldId === course.id);
  const unchanged = UNCHANGED_COURSES.includes(course.id);
  const via = satisfiedVia.get(course.id) ?? null;
  const taken = takenIds.has(course.id);

  // "Un curso sólo se puede homologar por otro curso": each new course counts once
  const usedFor = new Map<string, string>();
  for (const [oldId, newId] of satisfiedVia) if (oldId !== course.id) usedFor.set(newId, oldId);

  if (!unchanged && !isInfra && options.length === 0 && !via) return null;

  return (
    <Wrapper title="Transición al plan nuevo">
      {unchanged && <Muted>Sin cambios: es el mismo curso en el plan 2026-20.</Muted>}

      {via && (
        <div className="transition-box" style={{ ...box, borderColor: '#16a34a66', background: 'rgba(22,163,74,0.12)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon icon={Check} size={14} style={{ color: '#86efac', flexShrink: 0 }} />
          <span style={{ flex: 1, fontSize: 13, color: 'var(--text-main)', lineHeight: 1.35 }}>
            Cumplida con <b>{newCourses.get(via)?.code ?? via}</b> {newCourses.get(via)?.name}
          </span>
          <button onClick={() => onSatisfyVia(course.id, null)} style={smallBtn} title="Quitar la equivalencia y desmarcar la materia">
            <Icon icon={Undo2} size={12} /> Deshacer
          </button>
        </div>
      )}

      {isInfra && (
        <p className="transition-box" style={{ ...box, fontSize: 12.5, color: 'var(--text-soft)', lineHeight: 1.45, margin: '0 0 6px' }}>
          {scenario
            ? <><b>Escenario {scenario.id}:</b> {scenario.audience} Cursos del escenario: {scenario.courses.join(', ')}.<br />{INFRA_INTERPRETATION_NOTE}</>
            : 'Ningún escenario de infraestructura aplica con las materias que marcaste (ya viste ISIS-3204, o viste ISIS-2203 sin ISIS-1304).'}
        </p>
      )}

      {options.length > 0 && !via && (
        <p style={{ margin: '2px 0 4px', fontSize: 12, color: 'var(--text-muted)' }}>
          Puede cumplirse con {options.length > 1 ? 'uno de estos cursos' : 'este curso'} del plan nuevo:
        </p>
      )}
      {!via && options.map((eq) => {
        const nc = newCourses.get(eq.newId);
        const usedOld = usedFor.get(eq.newId);
        return (
          <div key={`${eq.newId}-${eq.scenario ?? 0}`} className="transition-box" style={{ ...box, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CourseLabel code={nc?.code ?? eq.newId} name={nc?.name ?? ''} scenario={eq.scenario} />
            {!taken && (
              usedOld
                ? <span style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'right' }}>Ya usado para {oldCourses.get(usedOld)?.code ?? usedOld}</span>
                : (
                  <button onClick={() => onSatisfyVia(course.id, eq.newId)} style={smallBtn} title="Marca esta materia como tomada con este curso del plan nuevo">
                    <Icon icon={Check} size={12} /> La cumplí
                  </button>
                )
            )}
          </div>
        );
      })}

      {course.code === 'EP' && (
        <Muted>
          En la malla 2024 las electivas profesionales son casillas de 2 cr (12 cr en total); un curso nuevo de 3 cr
          cuenta por sus 3 créditos.
        </Muted>
      )}

      <GeneralRules />
    </Wrapper>
  );
}

// ── Plan 2026-20 (new) ──────────────────────────────────────────────────────

function NewPlanView({ course }: { course: Course }) {
  const oldCourses = courseLookup(OLD_PLAN_ID);
  const targets = oldTargetsForNew(course.id);
  const unchanged = UNCHANGED_COURSES.includes(course.id);
  if (!unchanged && targets.length === 0) return null;

  return (
    <Wrapper title="Equivale en el pensum 2024">
      {unchanged && <Muted>Sin cambios: es el mismo curso en el pensum 2024.</Muted>}
      {targets.length > 0 && (
        <p style={{ margin: '2px 0 4px', fontSize: 12, color: 'var(--text-muted)' }}>
          Para estudiantes antiguos (ingreso antes de 2025-20), cuenta como {targets.length > 1 ? 'uno de' : ''}:
        </p>
      )}
      {targets.map((eq: Equivalence) => {
        const oc = eq.oldId === OLD_EP ? null : oldCourses.get(eq.oldId);
        return (
          <div key={`${eq.oldId}-${eq.scenario ?? 0}`} className="transition-box" style={box}>
            <CourseLabel
              code={eq.oldId === OLD_EP ? 'ISIS-3xxx' : (oc?.code ?? eq.oldId)}
              name={eq.oldId === OLD_EP ? 'Electiva Profesional' : (oc?.name ?? '')}
              scenario={eq.scenario}
            />
          </div>
        );
      })}
      {targets.some((eq) => eq.scenario) && <Muted>{INFRA_INTERPRETATION_NOTE}</Muted>}
      <GeneralRules />
    </Wrapper>
  );
}

// ── Shared bits ─────────────────────────────────────────────────────────────

function courseLookup(planId: string): Map<string, Course> {
  return new Map(getCurriculum(planId).courses.map((c) => [c.id, c]));
}

const box: React.CSSProperties = {
  background: 'rgba(7, 22, 42, 0.72)',
  border: '1px solid rgba(137,178,236,0.18)',
  borderLeft: `3px solid ${ACCENT}`,
  borderRadius: 8,
  padding: '5px 8px',
  marginBottom: 4,
};

const smallBtn: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0,
  background: 'rgba(192,132,252,0.12)', border: `1px solid ${ACCENT}66`, borderRadius: 6,
  color: ACCENT, fontSize: 12, fontWeight: 700, padding: '3px 7px', cursor: 'pointer', whiteSpace: 'nowrap',
};

function Wrapper({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="transition-section" style={{ marginBottom: 12 }}>
      <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-soft)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Icon icon={ArrowLeftRight} size={13} style={{ color: ACCENT }} /> {title}
      </p>
      {children}
    </div>
  );
}

function CourseLabel({ code, name, scenario }: { code: string; name: string; scenario?: number }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-main)' }}>{code}</span>
        {scenario && (
          <span style={{ fontSize: 10, fontWeight: 700, border: `1px solid ${ACCENT}66`, borderRadius: 4, padding: '0 4px', color: ACCENT }}>
            Esc. {scenario}
          </span>
        )}
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.3 }}>{name}</div>
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: '2px 0 6px', fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.4 }}>{children}</p>;
}

function GeneralRules() {
  return (
    <details style={{ marginTop: 4 }}>
      <summary style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>Reglas generales de la transición</summary>
      <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.45 }}>
        {GENERAL_RULES.map((r) => <li key={r}>{r}</li>)}
      </ul>
    </details>
  );
}
