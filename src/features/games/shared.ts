import type { GameListItem, GameResult } from '@/types';

export const DEFAULT_GAMES_PAGE_SIZE = 25;

export const RESULT_LABEL: Record<GameResult, string> = {
  win: 'Win',
  loss: 'Loss',
  draw: 'Draw',
  unknown: 'Unknown',
};

export const RESULT_STYLE: Record<GameResult, string> = {
  win: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  loss: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  draw: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  unknown: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
};

export function isGameUnrated(game: GameListItem): boolean {
  if (game.isRated === false) {
    return true;
  }

  if (game.isRated === true) {
    return false;
  }

  return game.pgn.toLowerCase().includes('[event "unrated') || game.pgn.toLowerCase().includes('[event "casual');
}

export function parsePageParam(rawPage: string | null): number {
  if (!rawPage) {
    return 1;
  }

  const value = Number(rawPage);

  if (!Number.isFinite(value) || value < 1) {
    return 1;
  }

  return Math.floor(value);
}
