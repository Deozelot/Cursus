import type { HighlightState } from '../types';

export interface NodeStyleInput {
  taken: boolean;
  current: boolean;
  dimmed: boolean;
  highlight: HighlightState;
  violation: boolean;
  isElective: boolean;
  hovered: boolean;
}

export interface NodeStyle {
  bgGradient: string;
  borderStyle: string;
  boxShadow: string;
  opacity: number;
  filterStyle: string;
  isNeutral: boolean;
}

export function resolveNodeStyle({
  taken,
  current,
  dimmed,
  highlight,
  violation,
  isElective,
  hovered,
}: NodeStyleInput): NodeStyle {
  const isNeutral = !taken && !current;

  let bgGradient = isNeutral
    ? 'linear-gradient(180deg, #0f2038, #0a1628)'
    : taken
    ? 'linear-gradient(180deg, #155236, #155236dd)'
    : 'linear-gradient(180deg, #1d3f74, #1d3f74dd)';

  let borderStyle = isNeutral
    ? '1px solid rgba(255,255,255,0.08)'
    : taken
    ? '2px solid #16a34a'
    : '2px solid #56afff';

  let boxShadow = isNeutral
    ? '0 10px 16px rgba(0,0,0,0.28)'
    : taken
    ? '0 0 0 1px #16a34a55, 0 10px 16px rgba(0,0,0,0.26)'
    : '0 0 0 1px #56afff55, 0 10px 16px rgba(0,0,0,0.26)';

  const opacity = dimmed ? 0.55 : isNeutral ? 1 : taken ? 0.9 : 0.95;
  const filterStyle = dimmed ? 'saturate(0.35)' : 'none';

  if (violation && isNeutral) {
    borderStyle = '2px solid #ef4444';
    boxShadow = '0 0 0 2px #ef444455, 0 0 12px 2px #ef444422';
  } else if (highlight === 'selected') {
    boxShadow = '0 0 0 3px #fbbf24, 0 0 18px 4px #fbbf2455';
  } else if (highlight === 'prereq') {
    boxShadow = '0 0 0 2.5px #60a5fa, 0 0 10px 2px #60a5fa55';
  } else if (highlight === 'dependent') {
    boxShadow = '0 0 0 2.5px #f87171, 0 0 10px 2px #f8717155';
  }

  if (isElective && isNeutral && !violation) {
    borderStyle = '1.5px dashed rgba(255,255,255,0.28)';
  }

  if (hovered && !highlight && isNeutral && !violation) {
    boxShadow = '0 0 0 2px rgba(160,214,255,0.38), 0 12px 20px rgba(0,0,0,0.34)';
  }

  return { bgGradient, borderStyle, boxShadow, opacity, filterStyle, isNeutral };
}
