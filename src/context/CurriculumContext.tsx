import { createContext, useContext } from 'react';
import type { Curriculum } from '../types';
import { CURRICULA } from '../data/curricula';

const CurriculumContext = createContext<Curriculum>(CURRICULA[0]);

export const CurriculumProvider = CurriculumContext.Provider;

/** The study plan currently being displayed. */
export function useCurriculum(): Curriculum {
  return useContext(CurriculumContext);
}
