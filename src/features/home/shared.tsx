import type { ReactNode } from 'react';
import {
  BoltIcon,
  CalendarDaysIcon,
  ClockIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';

import type { RatingHistory } from '@/store/repositories';
import type { GameResult, ImportedGame, TimeControlCategory } from '@/types';

export enum HomeTimeControl {
  Blitz = 'blitz',
  Daily = 'daily',
  Bullet = 'bullet',
  Rapid = 'rapid',
}

export enum ChartRange {
  OneMonth = '1m',
  ThreeMonths = '3m',
  SixMonths = '6m',
  OneYear = '1y',
  All = 'all',
}

export const CONTROL_ORDER: HomeTimeControl[] = [
  HomeTimeControl.Blitz,
  HomeTimeControl.Daily,
  HomeTimeControl.Bullet,
  HomeTimeControl.Rapid,
];

export const CONTROL_LABEL: Record<TimeControlCategory, string> = {
  blitz: 'Blitz',
  daily: 'Daily',
  bullet: 'Bullet',
  rapid: 'Rapid',
  unknown: 'Unknown',
};

export const CONTROL_ICON: Record<TimeControlCategory, ReactNode> = {
  blitz: <BoltIcon className="h-4 w-4" />,
  daily: <CalendarDaysIcon className="h-4 w-4" />,
  bullet: <PaperAirplaneIcon className="h-4 w-4" />,
  rapid: <ClockIcon className="h-4 w-4" />,
  unknown: <ClockIcon className="h-4 w-4" />,
};

export const RESULT_CARD_STYLE: Record<GameResult, string> = {
  win: 'border-emerald-300/80 bg-emerald-500/10 hover:bg-emerald-500/15 dark:border-emerald-500/60 dark:bg-emerald-500/15',
  draw: 'border-emerald-300/60 bg-emerald-500/5 hover:bg-emerald-500/10 dark:border-emerald-500/50 dark:bg-emerald-500/10',
  loss: 'border-rose-300/80 bg-rose-500/10 hover:bg-rose-500/15 dark:border-rose-500/60 dark:bg-rose-500/15',
  unknown: 'border-[var(--panel-border)] bg-[var(--panel-bg)] hover:bg-slate-500/5',
};

export const CHART_RANGES: Array<{ value: ChartRange; label: string }> = [
  { value: ChartRange.OneMonth, label: '1M' },
  { value: ChartRange.ThreeMonths, label: '3M' },
  { value: ChartRange.SixMonths, label: '6M' },
  { value: ChartRange.OneYear, label: '1Y' },
  { value: ChartRange.All, label: 'All' },
];

export const MATCH_HEADER_GRID_CLASS =
  'grid grid-cols-12 items-center gap-x-2 gap-y-0 px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]';
export const MATCH_ROW_GRID_CLASS = 'grid grid-cols-12 items-center gap-x-2 gap-y-0 text-sm';

export function formatDateLabel(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function parsePgnTag(pgn: string, tag: string): string | null {
  const pattern = new RegExp(`\\[${tag} "([^"]+)"\\]`);
  const match = pattern.exec(pgn);
  return match?.[1] ?? null;
}

export function parseTimeControlLabel(pgn: string, fallback: TimeControlCategory): string {
  const raw = parsePgnTag(pgn, 'TimeControl');

  if (!raw) {
    return CONTROL_LABEL[fallback];
  }

  if (raw.includes('/')) {
    return 'Daily';
  }

  const baseToken = raw.split('+')[0] ?? '';
  const base = Number(baseToken);

  if (!Number.isFinite(base) || base <= 0) {
    return CONTROL_LABEL[fallback];
  }

  if (base < 60) {
    return `${base}s`;
  }

  const mins = Math.floor(base / 60);
  return `${mins} min.`;
}

export function parsePlayerRows(game: ImportedGame, activeUser: string) {
  const whiteElo = parsePgnTag(game.pgn, 'WhiteElo');
  const blackElo = parsePgnTag(game.pgn, 'BlackElo');

  const activeIsWhite = game.playerColor === 'white';

  const whiteName = activeIsWhite ? activeUser : game.opponent;
  const blackName = activeIsWhite ? game.opponent : activeUser;

  return {
    white: {
      name: whiteName,
      rating: whiteElo ?? (activeIsWhite && game.playerRating ? String(game.playerRating) : '—'),
    },
    black: {
      name: blackName,
      rating: blackElo ?? (!activeIsWhite && game.playerRating ? String(game.playerRating) : '—'),
    },
  };
}

export function parseResultScore(game: ImportedGame): { white: string; black: string } {
  if (game.result === 'draw') {
    return { white: '½', black: '½' };
  }

  if (game.result === 'unknown') {
    return { white: '-', black: '-' };
  }

  const playerWon = game.result === 'win';
  const activeIsWhite = game.playerColor === 'white';

  if ((playerWon && activeIsWhite) || (!playerWon && !activeIsWhite)) {
    return { white: '1', black: '0' };
  }

  return { white: '0', black: '1' };
}

export function isGameUnrated(game: ImportedGame): boolean {
  if (game.isRated === false) {
    return true;
  }

  if (game.isRated === true) {
    return false;
  }

  const event = (parsePgnTag(game.pgn, 'Event') ?? '').toLowerCase();
  return event.includes('unrated') || event.includes('casual') || event.includes('unranked');
}

export function getPlayerRating(game: ImportedGame): number | null {
  if (typeof game.playerRating === 'number') {
    return game.playerRating;
  }

  const ratingTag = game.playerColor === 'white' ? 'WhiteElo' : 'BlackElo';
  const ratingText = parsePgnTag(game.pgn, ratingTag);

  if (!ratingText) {
    return null;
  }

  const rating = Number(ratingText);
  return Number.isFinite(rating) ? rating : null;
}

export function formatRatingChange(previousRating: number | null, currentRating: number | null): string {
  if (previousRating === null || currentRating === null) {
    return '—';
  }

  const diff = currentRating - previousRating;

  if (diff > 0) {
    return `+${diff}`;
  }

  if (diff < 0) {
    return `${diff}`;
  }

  return '0';
}

export function getMoveCountFromPgn(pgn: string): number {
  try {
    const moves = pgn
      .split('\n')
      .filter((line) => !line.startsWith('['))
      .join(' ')
      .trim();

    if (!moves) {
      return 0;
    }

    return moves
      .split(/\s+/)
      .filter(
        (token) =>
          token &&
          !token.includes('.') &&
          token !== '1-0' &&
          token !== '0-1' &&
          token !== '1/2-1/2',
      ).length;
  } catch {
    return 0;
  }
}

function getRangeCutoff(latestDate: string, range: ChartRange): Date | null {
  if (range === ChartRange.All) {
    return null;
  }

  const cutoff = new Date(latestDate);

  if (range === ChartRange.OneMonth) cutoff.setMonth(cutoff.getMonth() - 1);
  if (range === ChartRange.ThreeMonths) cutoff.setMonth(cutoff.getMonth() - 3);
  if (range === ChartRange.SixMonths) cutoff.setMonth(cutoff.getMonth() - 6);
  if (range === ChartRange.OneYear) cutoff.setFullYear(cutoff.getFullYear() - 1);

  return cutoff;
}

export function filterHistoryByRange(history: RatingHistory, range: ChartRange): RatingHistory {
  if (range === ChartRange.All || history.data.length === 0) {
    return history;
  }

  const sorted = [...history.data].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  const cutoff = getRangeCutoff(sorted[sorted.length - 1].date, range);

  const filtered = cutoff
    ? sorted.filter((point) => new Date(point.date).getTime() >= cutoff.getTime())
    : sorted;

  return {
    ...history,
    data: filtered,
    currentRating: filtered.length > 0 ? filtered[filtered.length - 1].rating : null,
  };
}

export function filterRecentMatchesByRange(
  games: ImportedGame[],
  selectedControl: HomeTimeControl,
  selectedRange: ChartRange,
): ImportedGame[] {
  const controlGames = games
    .filter((game) => game.timeControl === selectedControl)
    .sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());

  if (controlGames.length === 0) {
    return [];
  }

  const cutoff = getRangeCutoff(controlGames[0].playedAt, selectedRange);

  return cutoff
    ? controlGames.filter((game) => new Date(game.playedAt).getTime() >= cutoff.getTime())
    : controlGames;
}
