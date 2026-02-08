import { Chess } from 'chess.js';

import { db } from '@/store/db';
import type {
  Puzzle,
  PuzzleAttemptResult,
  PuzzleGenerationOptions,
  TrainingSession,
} from '@/types';

const sessions = new Map<string, TrainingSession>();

export async function generatePuzzles(
  gameId: string,
  options: PuzzleGenerationOptions = {},
): Promise<number> {
  const game = await db.games.get(gameId);

  if (!game) {
    throw new Error('Game not found.');
  }

  const includeInaccuracy = options.includeInaccuracy ?? false;

  const rows = await db.analysis.where('gameId').equals(gameId).toArray();
  const sourceRows = rows
    .filter((row) => toTurnFromFen(row.fenBefore) === game.playerColor)
    .filter((row) =>
      includeInaccuracy
        ? row.label === 'mistake' || row.label === 'blunder' || row.label === 'inaccuracy'
        : row.label === 'mistake' || row.label === 'blunder',
    );

  let inserted = 0;

  await db.transaction('rw', db.puzzles, async () => {
    for (const row of sourceRows) {
      const existing = await db.puzzles.where('[gameId+sourcePly]').equals([gameId, row.ply]).first();

      if (existing) {
        continue;
      }

      const chess = new Chess(row.fenBefore);

      const puzzle: Puzzle = {
        id: `${gameId}-${row.ply}`,
        gameId,
        sourcePly: row.ply,
        fen: row.fenBefore,
        sideToMove: chess.turn() === 'w' ? 'white' : 'black',
        bestMoveUci: row.bestMoveUci,
        pvUci: row.pvUci.slice(0, 3),
        difficulty: row.label === 'blunder' ? 'hard' : 'medium',
      };

      await db.puzzles.put(puzzle);
      inserted += 1;
    }
  });

  return inserted;
}

export async function getAllPuzzles(): Promise<Puzzle[]> {
  return db.puzzles.toArray();
}

export async function startTrainingSession(size: number): Promise<TrainingSession> {
  const puzzles = await db.puzzles.toArray();

  if (puzzles.length === 0) {
    throw new Error('No puzzles available. Generate puzzles from analyzed games first.');
  }

  const shuffled = [...puzzles].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.max(1, size));

  const session: TrainingSession = {
    id: crypto.randomUUID(),
    puzzleIds: selected.map((puzzle) => puzzle.id),
    size: selected.length,
    currentIndex: 0,
    attempts: 0,
    correct: 0,
  };

  sessions.set(session.id, session);

  return session;
}

export async function submitPuzzleMove(
  sessionId: string,
  puzzleId: string,
  moveUci: string,
): Promise<PuzzleAttemptResult> {
  const session = sessions.get(sessionId);

  if (!session) {
    throw new Error('Training session expired. Start a new session.');
  }

  const puzzle = await db.puzzles.get(puzzleId);

  if (!puzzle) {
    throw new Error('Puzzle not found.');
  }

  const normalized = normalizeUci(moveUci);
  const correct = normalized === normalizeUci(puzzle.bestMoveUci);

  await db.attempts.put({
    id: crypto.randomUUID(),
    puzzleId,
    attemptedMoveUci: normalized,
    correct,
    attemptedAt: new Date().toISOString(),
  });

  session.attempts += 1;

  if (correct) {
    session.correct += 1;
  }

  const nextIndex = Math.min(session.currentIndex + 1, session.puzzleIds.length);
  session.currentIndex = nextIndex;

  const completed = nextIndex >= session.puzzleIds.length;

  return {
    correct,
    bestMoveUci: puzzle.bestMoveUci,
    pvUci: puzzle.pvUci,
    completed,
    nextPuzzleId: completed ? null : session.puzzleIds[nextIndex],
    accuracy: session.attempts === 0 ? 0 : session.correct / session.attempts,
  };
}

export async function getPuzzleById(id: string): Promise<Puzzle | undefined> {
  return db.puzzles.get(id);
}

export async function getPuzzleStats(): Promise<{ attempts: number; correct: number; accuracy: number }> {
  const attempts = await db.attempts.toArray();

  const total = attempts.length;
  const correct = attempts.filter((item) => item.correct).length;

  return {
    attempts: total,
    correct,
    accuracy: total === 0 ? 0 : correct / total,
  };
}

function normalizeUci(input: string): string {
  return input.trim().toLowerCase();
}

function toTurnFromFen(fen: string): 'white' | 'black' {
  return fen.split(' ')[1] === 'b' ? 'black' : 'white';
}
