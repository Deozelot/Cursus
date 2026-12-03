import type { Course } from '../types';

// Source: "Currículo 2024 – Ingeniería de Sistemas y Computación" (versión con
// Precálculo), Departamento de Ingeniería de Sistemas y Computación, Uniandes.
// Official PDF: https://sistemas.uniandes.edu.co/images/Programas/ISIS/curriculo-byn-2024-Precalculo.pdf
//
// Transcription conventions (same as plan 2026-20):
//   • "A o B" prerequisite alternatives → the option that exists in this plan.
//   • Elective credit slots are one node per slot, exactly as drawn in the chart
//     (e.g. Electivas Científicas = 6 slots × 1 cr, Electivas Profesionales = 6 × 2 cr).
//   • Area colours: the official 2024 chart is black & white and has no area
//     legend, so areas below are this project's classification, reusing the
//     2026-20 area palette.
//
// Decisions that deviate from a literal reading of the chart are recorded in
// each course's `notes` so they are visible in the app's detail panel.

const RLEC = 'LENG-2999'; // Requisito de lectura en inglés
const ESCR2 = 'ESCR-1102'; // Escritura Universitaria 2 (requisito de español)

type Def = Omit<Course, 'prerequisites'> & { prerequisites?: string[] };

function c(def: Def): Course {
  return { prerequisites: [], ...def };
}

function slots(
  prefix: string,
  count: number,
  base: Omit<Def, 'id'>,
): Course[] {
  return Array.from({ length: count }, (_, i) =>
    c({ ...base, id: `${prefix}${String.fromCharCode(65 + i)}`, isElective: true }),
  );
}

const EP_NOTE =
  'Electiva profesional: cursos ISIS de nivel 3 o 4 de la lista publicada por el Departamento. ' +
  'Los de nivel 4 requieren ISIS-2007, por lo que se usa como prerrequisito (igual que ISIS-2011 en el plan 2026-20). ' +
  'Revisa los prerrequisitos de cada electiva en la oferta de cursos.';

const ECIEN_NOTE =
  'Electivas científicas: mínimo 6 créditos de la lista publicada en la página web del Departamento ' +
  '(la malla los dibuja como 6 casillas de 1 crédito).';

const C7_NOTE =
  'Solo se debe tomar uno entre ISIS-3425 e ISIS-3710. Si se toman ambos, uno vale como ' +
  'electiva profesional o como CLE.';

const base: Course[] = [
  // ── SEMESTRE 1 (16 créditos) ───────────────────────────────────────
  c({ id: 'MATE-1201', code: 'MATE-1201', name: 'Precálculo', credits: 3, area: 'fundamentos', semester: 1 }),
  c({ id: 'ISIS-1221', code: 'ISIS-1221', name: 'Introducción a la Programación', credits: 3, area: 'ciencias', semester: 1 }),
  c({ id: 'ISIS-1001', code: 'ISIS-1001', name: 'Introducción a la Ingeniería de Sistemas', credits: 3, area: 'proyectos', semester: 1 }),
  c({ id: 'ESCR-1101', code: 'ESCR-1101', name: 'Escritura Universitaria 1', credits: 2, area: 'educacion', semester: 1 }),
  c({
    id: 'ESCR-1102', code: 'ESCR-1102', name: 'Escritura Universitaria 2', credits: 2, area: 'educacion', semester: 1,
    prerequisites: ['ESCR-1101'],
    notes: 'Escritura 1 y 2 aparecen en el mismo semestre (cursos de 8 semanas). Como ESCR-1101 es ' +
      'prerrequisito, el generador de planes los ubica en semestres consecutivos.',
  }),
  c({ id: 'DERE-1300', code: 'DERE-1300', name: 'Constitución y Democracia', credits: 3, area: 'educacion', semester: 1 }),

  // ── SEMESTRE 2 (15 créditos) ───────────────────────────────────────
  c({ id: 'CBU-CBCA', code: 'CBCA', name: 'Electiva CBU (CBCA)', credits: 2, area: 'educacion', semester: 2, isElective: true }),
  c({
    id: 'MATE-1203', code: 'MATE-1203', name: 'Cálculo Diferencial', credits: 3, area: 'fundamentos', semester: 2,
    prerequisites: ['MATE-1201'],
    notes: 'La malla no muestra prerrequisito, pero esta versión es para quienes inician con Precálculo. ' +
      'Si fuiste clasificado directamente a Cálculo, marca MATE-1201 como tomada.',
  }),
  c({
    id: 'ISIS-1107', code: 'ISIS-1107', name: 'Fundamentos Matemáticos para Computación', credits: 3, area: 'ciencias', semester: 2,
    prerequisites: ['ISIS-1221', 'MATE-1201'],
  }),
  c({
    id: 'ISIS-1225', code: 'ISIS-1225', name: 'Estructuras de Datos y Algoritmos', credits: 3, area: 'ciencias', semester: 2,
    prerequisites: ['ISIS-1221'],
  }),
  c({ id: 'CBCC-1177', code: 'CBCC-1177', name: 'COL: Espacio, Tiempo, Diferencia', credits: 2, area: 'educacion', semester: 2 }),
  c({ id: 'CBU-CBCO', code: 'CBCO', name: 'Electiva CBU (CBCO)', credits: 2, area: 'educacion', semester: 2, isElective: true }),

  // ── SEMESTRE 3 (18 créditos) ───────────────────────────────────────
  c({ id: 'FISI-1518', code: 'FISI-1518', name: 'Física 1', credits: 3, area: 'fundamentos', semester: 3, prerequisites: ['MATE-1203'] }),
  c({
    id: 'MATE-1214', code: 'MATE-1214', name: 'Cálculo Integral y Ecuaciones Diferenciales', credits: 3, area: 'fundamentos', semester: 3,
    prerequisites: ['MATE-1203'],
  }),
  c({ id: 'MATE-1105', code: 'MATE-1105', name: 'Álgebra Lineal 1', credits: 3, area: 'fundamentos', semester: 3, prerequisites: ['MATE-1203'] }),
  c({
    id: 'ISIS-1106', code: 'ISIS-1106', name: 'Lenguajes y Máquinas', credits: 3, area: 'ciencias', semester: 3,
    prerequisites: ['ISIS-1107', 'ISIS-1225'],
    corequisites: ['ESCR-1102'],
    notes: 'Prerrequisito oficial: (ISIS-1104 o ISIS-1107 o MATE-1102) y ISIS-1225. ' +
      'Correquisito ESCR-1102 (flecha punteada en la malla).',
  }),
  c({
    id: 'ISIS-1226', code: 'ISIS-1226', name: 'Diseño y Programación Orientada a Objetos', credits: 3, area: 'ciencias', semester: 3,
    prerequisites: ['ISIS-1225'],
  }),
  c({ id: RLEC, code: RLEC, name: 'Requisito Lectura en Inglés', credits: 0, area: 'educacion', semester: 3 }),
  c({
    id: 'ISIS-1304', code: 'ISIS-1304', name: 'Fundamentos de Infraestructura Tecnológica', credits: 3, area: 'infraestructura', semester: 3,
    prerequisites: ['ISIS-1225'],
  }),

  // ── SEMESTRE 4 (18 créditos) ───────────────────────────────────────
  c({
    id: 'FISI-1528', code: 'FISI-1528', name: 'Física 2', credits: 3, area: 'fundamentos', semester: 4,
    prerequisites: ['FISI-1518'],
    notes: 'La malla dice "FISI-1018 o FISI-1528" (errata: el curso no puede ser su propio prerrequisito). ' +
      'Se usa FISI-1518 (Física 1).',
  }),
  c({
    id: 'MATE-1207', code: 'MATE-1207', name: 'Cálculo Vectorial', credits: 3, area: 'fundamentos', semester: 4,
    prerequisites: ['MATE-1105', 'MATE-1214'],
  }),
  c({
    id: 'ISIS-1105', code: 'ISIS-1105', name: 'Diseño y Análisis de Algoritmos', credits: 3, area: 'ciencias', semester: 4,
    prerequisites: ['ISIS-1107', 'ISIS-1226', 'MATE-1105'],
    notes: 'Prerrequisito oficial: (ISIS-1104 o ISIS-1107 o MATE-1102) y ISIS-1226 y MATE-1105.',
  }),
  c({ id: 'ISIS-2304', code: 'ISIS-2304', name: 'Sistemas Transaccionales', credits: 3, area: 'datos', semester: 4, prerequisites: ['ISIS-1226'] }),
  c({ id: 'ISIS-2603', code: 'ISIS-2603', name: 'Desarrollo de Software en Equipo', credits: 3, area: 'software', semester: 4, prerequisites: ['ISIS-1226'] }),
  c({ id: 'ISIS-1404', code: 'ISIS-1404', name: 'TI en las Organizaciones', credits: 3, area: 'negocios', semester: 4, prerequisites: ['ISIS-1221'] }),

  // ── SEMESTRE 5 (18 créditos) ───────────────────────────────────────
  c({
    id: 'IIND-2401', code: 'IIND-2401', name: 'Análisis de Decisión e Inversión', credits: 3, area: 'complemento', semester: 5,
    prerequisites: ['MATE-1203', 'ISIS-1001'],
  }),
  c({
    id: 'IIND-2106', code: 'IIND-2106', name: 'Probabilidad y Estadística', credits: 3, area: 'fundamentos', semester: 5,
    prerequisites: ['MATE-1105', 'MATE-1214'],
  }),
  c({
    id: 'ISIS-2007', code: 'ISIS-2007', name: 'Diseño de Productos e Innovación en TI', credits: 3, area: 'proyectos', semester: 5,
    prerequisites: ['ISIS-2603', RLEC],
  }),
  c({ id: 'ISIS-2503', code: 'ISIS-2503', name: 'Arquitectura y Diseño de Software', credits: 3, area: 'software', semester: 5, prerequisites: ['ISIS-2603'] }),
  c({ id: 'ISIS-2403', code: 'ISIS-2403', name: 'Arquitectura Empresarial', credits: 3, area: 'negocios', semester: 5, prerequisites: ['ISIS-1404'] }),
  c({
    id: 'ISIS-2203', code: 'ISIS-2203', name: 'Infraestructura Computacional', credits: 3, area: 'infraestructura', semester: 5,
    prerequisites: ['ISIS-1304', 'ISIS-1226'],
  }),

  // ── SEMESTRE 6 (17 créditos) ───────────────────────────────────────
  ...slots('ECIEN-6', 3, { code: 'ECIEN', name: 'Electiva Científica', credits: 1, area: 'fundamentos', semester: 6, notes: ECIEN_NOTE }),
  c({
    id: 'ISIS-3302', code: 'ISIS-3302', name: 'Modelado, Simulación y Optimización', credits: 3, area: 'ciencias', semester: 6,
    prerequisites: ['ISIS-1105', 'IIND-2106'],
  }),
  c({
    id: 'ISIS-3301', code: 'ISIS-3301', name: 'Inteligencia de Negocios', credits: 3, area: 'datos', semester: 6,
    prerequisites: ['ISIS-2304', 'ISIS-1404', 'IIND-2106', 'MATE-1207'],
  }),
  c({
    id: 'ISIS-3425', code: 'ISIS-3425', name: 'Sistemas Empresariales', credits: 3, area: 'negocios', semester: 6,
    prerequisites: ['IIND-2401', 'ISIS-2403', 'ISIS-2603'],
    choiceGroup: 'C7',
    notes: C7_NOTE,
  }),
  c({
    id: 'ISIS-3710', code: 'ISIS-3710', name: 'Programación con Tecnologías Web', credits: 3, area: 'software', semester: 6,
    prerequisites: ['ISIS-2503'],
    choiceGroup: 'C7',
    notes: C7_NOTE,
  }),
  c({
    id: 'ISIS-3204', code: 'ISIS-3204', name: 'Infraestructura de Comunicaciones', credits: 3, area: 'infraestructura', semester: 6,
    prerequisites: ['ISIS-1304', 'ISIS-1225', 'FISI-1528'],
    notes: 'Prerrequisito oficial: ISIS-1304 y ISIS-1225 y (FISI-1028 o FISI-1528).',
  }),
  c({ id: 'CBU-CBPC', code: 'CBPC', name: 'Electiva CBU (CBPC)', credits: 2, area: 'educacion', semester: 6, isElective: true }),

  // ── SEMESTRE 7 (17 créditos) ───────────────────────────────────────
  ...slots('ECIEN-7', 3, { code: 'ECIEN', name: 'Electiva Científica', credits: 1, area: 'fundamentos', semester: 7, notes: ECIEN_NOTE }),
  ...slots('CLE-7', 3, { code: 'CLE', name: 'CLE', credits: 1, area: 'educacion', semester: 7 }),
  ...slots('EP-7', 4, { code: 'EP', name: 'Electiva Profesional', credits: 2, area: 'software', semester: 7, prerequisites: ['ISIS-2007'], notes: EP_NOTE }),
  c({
    id: 'ISIS-3510', code: 'ISIS-3510', name: 'Construcción de Aplicaciones Móviles', credits: 3, area: 'software', semester: 7,
    prerequisites: ['ISIS-2503', 'ISIS-3204'],
  }),

  // ── SEMESTRE 8 (15 créditos) ───────────────────────────────────────
  ...slots('CBU-8', 3, { code: 'CBU', name: 'Electiva CBU', credits: 2, area: 'educacion', semester: 8 }),
  ...slots('EP-8', 2, { code: 'EP', name: 'Electiva Profesional', credits: 2, area: 'software', semester: 8, prerequisites: ['ISIS-2007'], notes: EP_NOTE }),
  c({
    id: 'ISIS-3007', code: 'ISIS-3007', name: 'Proyecto de Grado', credits: 3, area: 'proyectos', semester: 8,
    prerequisites: ['ISIS-3204'], // + level 1–2 obligatory courses, added below
    notes: 'Para inscribir Proyecto de Grado se deben haber aprobado todas las materias obligatorias ' +
      'de nivel 1 y 2 (códigos X-1xxx y X-2xxx).',
  }),
  c({ id: 'LENG-3999', code: 'LENG-3999', name: 'Requisito Dominio de Lengua Extranjera', credits: 0, area: 'educacion', semester: 8 }),
  c({
    id: 'EREG-8', code: 'EREG', name: 'Electiva Regulada de Otra Ingeniería', credits: 2, area: 'complemento', semester: 8,
    isElective: true,
  }),
];

// ── Rules from the chart's footnotes ────────────────────────────────────────

/** Level of a course from its code: "ISIS-2304" → 2. Placeholders (CBU, EP…) → null. */
function level(code: string): number | null {
  const m = /^[A-Z]{4}-(\d)\d{3}$/.exec(code);
  return m ? Number(m[1]) : null;
}

const LEVEL_1_2_OBLIGATORY = base
  .filter((x) => !x.isElective && !x.choiceGroup && (level(x.code) === 1 || level(x.code) === 2))
  .map((x) => x.id);

export const courses2024: Course[] = base.map((course) => {
  let prerequisites = course.prerequisites;

  // "Todas las materias (ISIS-XXXX) de los semestres 6, 7 y 8 tienen como
  //  prerrequisito el requisito de lectura en Inglés y Español (ESCR-1102)."
  // Electivas Profesionales are ISIS courses too.
  const isUpperIsis = course.semester >= 6 && (course.code.startsWith('ISIS-') || course.code === 'EP');
  if (isUpperIsis) prerequisites = [...prerequisites, RLEC, ESCR2];

  // "Para inscribir proyecto de grado se debe haber aprobado todas las materias
  //  obligatorias de nivel 1 y 2."
  if (course.id === 'ISIS-3007') prerequisites = [...prerequisites, ...LEVEL_1_2_OBLIGATORY];

  return { ...course, prerequisites: [...new Set(prerequisites)] };
});
