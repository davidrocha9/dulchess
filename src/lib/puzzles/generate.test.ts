import { describe, expect, it } from 'vitest';

import { buildPuzzlesFromAnalysis } from '@/lib/puzzles/generate';
import type { MoveAnalysis } from '@/types';

const rows: MoveAnalysis[] = [
  {
    gameId: 'g1',
    ply: 5,
    fenBefore: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    playedMoveUci: 'g1f3',
    bestMoveUci: 'd2d4',
    playedEvalCp: -20,
    bestEvalCp: 45,
    deltaCp: 65,
    label: 'inaccuracy',
    pvUci: ['d2d4', 'e5d4', 'd1d4'],
  },
  {
    gameId: 'g1',
    ply: 9,
    fenBefore: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 2 3',
    playedMoveUci: 'g8f6',
    bestMoveUci: 'f8c5',
    playedEvalCp: -90,
    bestEvalCp: 130,
    deltaCp: 220,
    label: 'mistake',
    pvUci: ['f8c5', 'c2c3', 'g8f6'],
  },
];

describe('buildPuzzlesFromAnalysis', () => {
  it('builds puzzles only from mistake and blunder moves', () => {
    const puzzles = buildPuzzlesFromAnalysis('g1', rows);

    expect(puzzles).toHaveLength(1);
    expect(puzzles[0]?.id).toBe('g1-9');
    expect(puzzles[0]?.bestMoveUci).toBe('f8c5');
    expect(puzzles[0]?.pvUci).toEqual(['f8c5', 'c2c3', 'g8f6']);
  });
});
