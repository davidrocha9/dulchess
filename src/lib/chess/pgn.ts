import { Chess } from 'chess.js';

import type { GameResult, ImportedGame, PlayerColor, TimeControlCategory } from '@/types';

export interface ChessComGamePayload {
  pgn: string;
  url?: string;
  uuid?: string;
  end_time?: number;
  time_control?: string;
  rated?: boolean;
  white?: {
    username: string;
    rating: number;
    result: string;
    '@id': string;
  };
  black?: {
    username: string;
    rating: number;
    result: string;
    '@id': string;
  };
}

export function parseChessComGame(
  game: ChessComGamePayload,
  username: string,
): ImportedGame | null {
  if (!game.pgn) {
    return null;
  }

  const parsed = new Chess();

  try {
    parsed.loadPgn(game.pgn);
  } catch {
    return null;
  }

  const headers = parsed.header();
  const normalized = username.toLowerCase();
  const white = (headers.White ?? '').toLowerCase();
  const black = (headers.Black ?? '').toLowerCase();

  let playerColor: PlayerColor;

  if (white === normalized) {
    playerColor = 'white';
  } else if (black === normalized) {
    playerColor = 'black';
  } else {
    return null;
  }

  const opponent =
    playerColor === 'white' ? (headers.Black ?? 'Unknown') : (headers.White ?? 'Unknown');

  const playedAt = game.end_time
    ? new Date(game.end_time * 1000).toISOString()
    : headers.UTCDate && headers.UTCTime
      ? new Date(`${headers.UTCDate}T${headers.UTCTime}Z`).toISOString()
      : new Date().toISOString();

  const result = deriveResult(headers.Result ?? '*', playerColor);
  const isRated = deriveRated(game, headers.Event);

  const idSource =
    game.uuid ?? game.url ?? `${headers.Event ?? ''}-${headers.Site ?? ''}-${playedAt}`;

  const playerRating = playerColor === 'white' ? game.white?.rating : game.black?.rating;

  return {
    id: `game-${hash(idSource)}`,
    username: normalized,
    opponent,
    result,
    isRated,
    timeControl: deriveTimeControl(game.time_control ?? headers.TimeControl ?? ''),
    playedAt,
    playerColor,
    pgn: game.pgn,
    initialFen: headers.FEN ?? 'start',
    playerRating,
  };
}

export function deriveTimeControl(raw: string): TimeControlCategory {
  const input = raw.trim().toLowerCase();

  if (!input) {
    return 'unknown';
  }

  if (input.includes('/')) {
    return 'daily';
  }

  const base = Number(input.split('+')[0]);

  if (!Number.isFinite(base)) {
    return 'unknown';
  }

  if (base < 180) {
    return 'bullet';
  }

  if (base < 600) {
    return 'blitz';
  }

  return 'rapid';
}

function deriveResult(resultToken: string, color: PlayerColor): GameResult {
  if (resultToken === '1/2-1/2') {
    return 'draw';
  }

  if (resultToken === '1-0') {
    return color === 'white' ? 'win' : 'loss';
  }

  if (resultToken === '0-1') {
    return color === 'black' ? 'win' : 'loss';
  }

  return 'unknown';
}

function deriveRated(game: ChessComGamePayload, eventHeader?: string | null): boolean {
  if (typeof game.rated === 'boolean') {
    return game.rated;
  }

  const event = (eventHeader ?? '').toLowerCase();

  if (!event) {
    return true;
  }

  if (event.includes('unrated') || event.includes('casual') || event.includes('unranked')) {
    return false;
  }

  if (event.includes('rated')) {
    return true;
  }

  return true;
}

function hash(value: string): string {
  let h = 0;

  for (let i = 0; i < value.length; i += 1) {
    h = (h << 5) - h + value.charCodeAt(i);
    h |= 0;
  }

  return Math.abs(h).toString(16);
}
