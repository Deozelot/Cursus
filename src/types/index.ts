import type { Node } from '@xyflow/react';

export type AreaType =
  | 'proyectos'
  | 'ciencias'
  | 'software'
  | 'infraestructura'
  | 'negocios'
  | 'datos'
  | 'ia'
  | 'complemento'
  | 'fundamentos'
  | 'educacion';

export interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  area: AreaType;
  semester: number;
  prerequisites: string[];
  /** Courses that must be taken before OR in the same semester (dashed arrow in the official chart). */
  corequisites?: string[];
  isElective?: boolean;
  /**
   * Courses sharing a choiceGroup are mutually exclusive alternatives: the
   * student takes only one of them (e.g. ISIS-3425 / ISIS-3710 in plan 2024).
   * Credits are counted once per group and the scheduler plans a single member.
   */
  choiceGroup?: string;
  /** Free-text clarification shown in the detail panel (transcription decisions, rules). */
  notes?: string;
}

/** A study plan (pensum) the app can display. */
export interface Curriculum {
  /** Stable id — also used to namespace persisted progress in localStorage. */
  id: string;
  /** Short label shown in the selector, e.g. "Plan 2026-20". */
  label: string;
  /** One-line description shown as the selector's tooltip. */
  description: string;
  /** Where the data was transcribed from. */
  source: string;
  courses: Course[];
}

export type HighlightState = 'prereq' | 'dependent' | 'selected' | null;

// The data payload stored inside each React Flow course node
export interface CourseNodeData extends Record<string, unknown> {
  course: Course;
  highlight: HighlightState;
  dimmed: boolean;
  taken: boolean;          // student has already completed this course
  satisfiedVia: string | null; // code of the new-plan course it was completed with (transition rules)
  current: boolean;        // student is taking this course in the current semester
  markMode: boolean;       // global flag: clicks toggle taken/current instead of highlighting
  plannedSemester: number | null; // semester assigned by the scheduler (null = no plan)
  violation: boolean;      // course has a prerequisite in the same or later semester
  dragDropMode: boolean;   // drag-and-drop plan editing is active
  onSelect: (id: string) => void;
}

// Full React Flow node type (used with NodeProps<T>)
export type CourseFlowNode = Node<CourseNodeData, 'course'>;

// ── Area metadata ─────────────────────────────────────────────────────────────

export const AREA_META: Record<
  AreaType,
  { label: string; bg: string; text: string; border: string }
> = {
  proyectos: {
    label: 'Proyectos',
    bg: '#0d4f6b',
    text: '#ffffff',
    border: '#0a3d54',
  },
  ciencias: {
    label: 'Ciencias de la Computación',
    bg: '#00838f',
    text: '#ffffff',
    border: '#005662',
  },
  software: {
    label: 'Programación y Software',
    bg: '#1565c0',
    text: '#ffffff',
    border: '#003c8f',
  },
  infraestructura: {
    label: 'Infraestructura',
    bg: '#4527a0',
    text: '#ffffff',
    border: '#000070',
  },
  negocios: {
    label: 'Negocios Digitales',
    bg: '#2e7d32',
    text: '#ffffff',
    border: '#1b5e20',
  },
  datos: {
    label: 'Datos',
    bg: '#388e3c',
    text: '#ffffff',
    border: '#1b5e20',
  },
  ia: {
    label: 'Inteligencia Artificial',
    bg: '#6a1b9a',
    text: '#ffffff',
    border: '#38006b',
  },
  complemento: {
    label: 'Complemento de Ingeniería',
    bg: '#b45309',
    text: '#ffffff',
    border: '#7c3d0d',
  },
  fundamentos: {
    label: 'Fundamentos de Ing. y Ciencias',
    bg: '#5d4037',
    text: '#ffffff',
    border: '#3e2723',
  },
  educacion: {
    label: 'Educación General',
    bg: '#546e7a',
    text: '#ffffff',
    border: '#29434e',
  },
};

export const AREA_ORDER: AreaType[] = [
  'proyectos',
  'ciencias',
  'software',
  'infraestructura',
  'negocios',
  'datos',
  'ia',
  'complemento',
  'fundamentos',
  'educacion',
];
