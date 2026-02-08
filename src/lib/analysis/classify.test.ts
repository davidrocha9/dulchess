import { describe, expect, it } from 'vitest';

import { classifyMoveDelta, normalizeEngineScore } from '@/lib/analysis/classify';

describe('classifyMoveDelta', () => {
  it('labels move quality by thresholds', () => {
    expect(classifyMoveDelta(10)).toBe('ok');
    expect(classifyMoveDelta(50)).toBe('inaccuracy');
    expect(classifyMoveDelta(120)).toBe('mistake');
    expect(classifyMoveDelta(260)).toBe('blunder');
  });
});

describe('normalizeEngineScore', () => {
  it('passes cp scores through', () => {
    expect(normalizeEngineScore('cp', 35)).toBe(35);
  });

  it('converts mate scores to large cp values', () => {
    expect(normalizeEngineScore('mate', 2)).toBe(99800);
    expect(normalizeEngineScore('mate', -3)).toBe(-99700);
  });
});
