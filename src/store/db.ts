import Dexie, { type Table } from 'dexie';

import type { ImportedGame, MoveAnalysis, Puzzle, PuzzleAttempt, ThemeSetting } from '@/types';

export interface SettingRecord {
  key: string;
  value: string;
}

export class DulchessDB extends Dexie {
  games!: Table<ImportedGame, string>;
  analysis!: Table<MoveAnalysis, [string, number]>;
  puzzles!: Table<Puzzle, string>;
  attempts!: Table<PuzzleAttempt, string>;
  settings!: Table<SettingRecord, string>;

  constructor() {
    super('dulchess');

    this.version(1).stores({
      games: 'id, username, playedAt, timeControl, playerColor',
      analysis: '[gameId+ply], gameId, label',
      puzzles: 'id, gameId, sourcePly, sideToMove, [gameId+sourcePly]',
      attempts: 'id, puzzleId, attemptedAt',
      settings: 'key',
    });
  }
}

export const db = new DulchessDB();

export const SETTINGS_KEYS = {
  theme: 'theme',
} as const;

export async function getThemeSetting(): Promise<ThemeSetting> {
  const row = await db.settings.get(SETTINGS_KEYS.theme);

  if (row?.value === 'light' || row?.value === 'dark' || row?.value === 'system') {
    return row.value;
  }

  return 'system';
}

export async function setThemeSetting(theme: ThemeSetting): Promise<void> {
  await db.settings.put({ key: SETTINGS_KEYS.theme, value: theme });
}

export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.games, db.analysis, db.puzzles, db.attempts, db.settings],
    async () => {
      await db.games.clear();
      await db.analysis.clear();
      await db.puzzles.clear();
      await db.attempts.clear();
      await db.settings.clear();
    },
  );
}
