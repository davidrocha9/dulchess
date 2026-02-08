import type { MoveLabel } from '@/types';

export function classifyMoveDelta(deltaCp: number): MoveLabel {
  if (deltaCp >= 250) {
    return 'blunder';
  }

  if (deltaCp >= 100) {
    return 'mistake';
  }

  if (deltaCp >= 50) {
    return 'inaccuracy';
  }

  return 'ok';
}

export function normalizeEngineScore(kind: 'cp' | 'mate', value: number): number {
  if (kind === 'cp') {
    return value;
  }

  const sign = Math.sign(value) || 1;
  return sign * (100_000 - Math.abs(value) * 100);
}
