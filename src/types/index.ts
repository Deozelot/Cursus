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
  isElective?: boolean;
}

export type HighlightState = 'prereq' | 'dependent' | 'selected' | null;

// The data payload stored inside a React Flow node
export interface CourseNodeData extends Record<string, unknown> {
  course: Course;
  highlight: HighlightState;
  dimmed: boolean;
  onSelect: (id: string) => void;
}

// Full React Flow node type for course nodes (used with NodeProps<T>)
import type { Node } from '@xyflow/react';
export type CourseFlowNode = Node<CourseNodeData, 'course'>;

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
