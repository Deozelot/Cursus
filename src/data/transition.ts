// Source: "Tenemos nuevo plan de estudios en el DISC" — reglas de transición
// para estudiantes de Ingeniería de Sistemas y Computación que entraron antes
// de 2025-20 (reglas-transicion-nuevo-plan-estudios-disc-estudiantes-antiguos.pdf).
//
// Purpose of the rules: students on the OLD plan (2024) keep it, and may take
// NEW courses (plan 2026-20) that then count as their old equivalent. They are
// not a conversion table for switching plans — the document says old students
// should in most cases NOT move to the new plan.
//
// General rules stated by the document (shown in the app):
//   • Start dates of the new courses are tentative.
//   • When a new course is launched, the old one it replaces usually disappears.
//   • Some new courses have different prerequisites than the old ones.
//   • A course can only be validated by ONE other course, of the same credits.
//   • Credits to graduate stay at 134.

/** Plan ids these rules connect (see src/data/curricula.ts). */
export const OLD_PLAN_ID = '2024';
export const NEW_PLAN_ID = '2026-20';

/**
 * Special old-plan target meaning "any Electiva Profesional slot" (ISIS-3xxx).
 * In plan 2024 those are the course nodes whose code is 'EP'.
 */
export const OLD_EP = 'EP';

export interface Equivalence {
  /** Course id in plan 2026-20. */
  newId: string;
  /** Course id in plan 2024, or OLD_EP for any Electiva Profesional slot. */
  oldId: string;
  /** Set for the infrastructure rows, which only apply in that scenario. */
  scenario?: InfraScenarioId;
}

export type InfraScenarioId = 1 | 2 | 3;

export interface InfraScenario {
  id: InfraScenarioId;
  /** Who the scenario is for, as worded in the document. */
  audience: string;
  /** Infrastructure courses of the 2024 plan the student has already taken. */
  seenOld: string[];
  /** Courses listed for the scenario, in the document's order. */
  courses: string[];
}

/** Table "para cada curso nuevo, el curso equivalente en el pénsum antiguo". */
export const TABLE_EQUIVALENCES: Equivalence[] = [
  // Ciencias de la computación
  { newId: 'ISIS-2111', oldId: 'ISIS-1106' },
  { newId: 'ISIS-2112', oldId: 'ISIS-1105' },
  // Datos
  { newId: 'ISIS-1511', oldId: 'ISIS-2304' },
  // Ingeniería de software
  { newId: 'ISIS-2211', oldId: 'ISIS-2603' },
  { newId: 'ISIS-2212', oldId: 'ISIS-2503' },
  { newId: 'ISIS-2213', oldId: 'ISIS-3510' },
  { newId: 'ISIS-2214', oldId: 'ISIS-3710' },
  // Proyectos
  { newId: 'ISIS-2011', oldId: 'ISIS-2007' },
  // Negocios digitales
  { newId: 'ISIS-2411', oldId: 'ISIS-2403' },
  // Inteligencia artificial
  { newId: 'ISIS-1611', oldId: 'ISIS-3302' },
  { newId: 'ISIS-1611', oldId: 'ISIS-1404' },
  { newId: 'ISIS-2611', oldId: 'ISIS-3301' },
  { newId: 'ISIS-2611', oldId: 'ISIS-3302' },
  { newId: 'ISIS-2611', oldId: OLD_EP },
  // Otros
  { newId: 'ISIS-3311', oldId: 'ISIS-3302' },
  { newId: 'ISIS-3311', oldId: OLD_EP },
  { newId: 'ISIS-3211', oldId: OLD_EP },
  { newId: 'FISI-A', oldId: 'FISI-1528' }, // Física A (FISI-1418) → Física 2
  { newId: 'FISI-B', oldId: 'FISI-1528' }, // Física B (FISI-1xxx) → Física 2
];

/** Infrastructure: three scenarios depending on what the student already took. */
export const INFRA_SCENARIOS: InfraScenario[] = [
  {
    id: 1,
    audience: 'No has visto ningún curso del área de infraestructura del pensum viejo.',
    seenOld: [],
    courses: ['ISIS-1311', 'ISIS-2311', 'ISIS-3311'],
  },
  {
    id: 2,
    audience: 'Solo has visto ISIS-1304 Fundamentos de Infraestructura Tecnológica del pensum viejo.',
    seenOld: ['ISIS-1304'],
    courses: ['ISIS-1304', 'ISIS-1311', 'ISIS-2311'],
  },
  {
    id: 3,
    audience: 'Has visto ISIS-1304 Fundamentos de Infraestructura Tecnológica e ISIS-2203 Infraestructura Computacional del pensum viejo.',
    seenOld: ['ISIS-1304', 'ISIS-2203'],
    courses: ['ISIS-1304', 'ISIS-2203', 'ISIS-2311'],
  },
];

/**
 * Which old course each new infrastructure course stands in for.
 *
 * INTERPRETATION: the document lists the courses of each scenario but does not
 * pair them with old courses. The pairing below follows the row alignment of
 * the old infrastructure sequence ISIS-1304 → ISIS-2203 → ISIS-3204: the k-th
 * course still to take replaces the k-th old course not yet taken. Shown in the
 * app as an interpretation to confirm with the Coordinación Académica.
 */
export const INFRA_EQUIVALENCES: Equivalence[] = [
  { scenario: 1, newId: 'ISIS-1311', oldId: 'ISIS-1304' },
  { scenario: 1, newId: 'ISIS-2311', oldId: 'ISIS-2203' },
  { scenario: 1, newId: 'ISIS-3311', oldId: 'ISIS-3204' },
  { scenario: 2, newId: 'ISIS-1311', oldId: 'ISIS-2203' },
  { scenario: 2, newId: 'ISIS-2311', oldId: 'ISIS-3204' },
  { scenario: 3, newId: 'ISIS-2311', oldId: 'ISIS-3204' },
];

export const INFRA_INTERPRETATION_NOTE =
  'El PDF lista los cursos de cada escenario pero no dice cuál curso viejo reemplaza cada uno; ' +
  'la correspondencia mostrada sigue el orden de las filas. Confírmala con la Coordinación Académica.';

/** "Los cursos ISIS-1001, ISIS-1221, ISIS-1225, ISIS-1226, ISIS-1107 e ISIS-3007 no tienen cambios." */
export const UNCHANGED_COURSES = ['ISIS-1001', 'ISIS-1221', 'ISIS-1225', 'ISIS-1226', 'ISIS-1107', 'ISIS-3007'];

export const GENERAL_RULES = [
  'No hay fechas definitivas para el despliegue de los cursos nuevos, sólo fechas tentativas.',
  'En la mayoría de los casos, cuando se despliegue un curso nuevo desaparecerá el curso viejo que este reemplace.',
  'Algunos cursos nuevos tienen prerrequisitos diferentes a los cursos viejos.',
  'Un curso sólo se puede homologar por otro curso del mismo número de créditos.',
  'La cantidad de créditos necesarios para graduarse se mantiene en 134.',
];
