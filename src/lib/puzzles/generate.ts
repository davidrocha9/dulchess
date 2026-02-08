import { Chess } from 'chess.js';

import type { MoveAnalysis, Puzzle } from '@/types';

export function buildPuzzlesFromAnalysis(gameId: string, rows: MoveAnalysis[]): Puzzle[] {
  return rows
    .filter((row) => row.label === 'mistake' || row.label === 'blunder')
    .map((row) => {
      const chess = new Chess(row.fenBefore);

      return {
        id: `${gameId}-${row.ply}`,
        gameId,
        sourcePly: row.ply,
        fen: row.fenBefore,
        sideToMove: chess.turn() === 'w' ? 'white' : 'black',
        bestMoveUci: row.bestMoveUci,
        pvUci: row.pvUci.slice(0, 3),
        difficulty: row.label === 'blunder' ? 'hard' : 'medium',
      };
    });
}
