import type { Curriculum } from '../types';
import { courses2026 } from './courses2026';
import { courses2024 } from './courses2024';

/** All study plans the app can show. The first entry is the default. */
export const CURRICULA: Curriculum[] = [
  {
    id: '2026-20',
    label: 'Plan 2026-20',
    description: 'Plan de estudios sugerido a partir de 2026-20 (nuevo)',
    source: 'Plan de Estudios Sugerido a partir de 2026-20 — Uniandes ISIS',
    courses: courses2026,
  },
  {
    id: '2024',
    label: 'Plan 2024',
    description: 'Currículo 2024 (pensum antiguo, versión con Precálculo)',
    source: 'Currículo 2024 – Ingeniería de Sistemas y Computación (curriculo-byn-2024-Precalculo.pdf)',
    courses: courses2024,
  },
];

export const DEFAULT_CURRICULUM_ID = CURRICULA[0].id;

export function getCurriculum(id: string): Curriculum {
  return CURRICULA.find((c) => c.id === id) ?? CURRICULA[0];
}
