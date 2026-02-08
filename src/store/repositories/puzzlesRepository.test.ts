import { beforeEach, describe, expect, it } from 'vitest';

import { db, clearAllData } from '@/store/db';
import {
  getPuzzleById,
  startTrainingSession,
  submitPuzzleMove,
} from '@/store/repositories/puzzlesRepository';

describe('puzzlesRepository training', () => {
  beforeEach(async () => {
    await clearAllData();

    await db.puzzles.bulkPut([
      {
        id: 'p1',
        gameId: 'g1',
        sourcePly: 3,
        fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
        sideToMove: 'black',
        bestMoveUci: 'd7d5',
        pvUci: ['d7d5', 'c2c4', 'e7e6'],
        difficulty: 'medium',
      },
    ]);
  });

  it('normalizes submitted UCI move and scores attempt', async () => {
    const session = await startTrainingSession(1);
    const firstPuzzle = await getPuzzleById(session.puzzleIds[0]);

    expect(firstPuzzle).toBeTruthy();

    const result = await submitPuzzleMove(session.id, firstPuzzle!.id, ' D7D5 ');

    expect(result.correct).toBe(true);
    expect(result.completed).toBe(true);

    const attempts = await db.attempts.toArray();
    expect(attempts).toHaveLength(1);
    expect(attempts[0]?.attemptedMoveUci).toBe('d7d5');
  });
});
