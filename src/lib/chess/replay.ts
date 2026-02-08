import { Chess } from 'chess.js';

import type { PlayerColor } from '@/types';

export interface ReplayMove {
  ply: number;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  turn: PlayerColor;
}

export interface ReplayGame {
  fens: string[];
  moves: ReplayMove[];
  clocksByPly: ReplayClockState[];
}

export interface ReplayClockState {
  white: string | null;
  black: string | null;
}

function parseClockSeconds(raw: string): number | null {
  const segments = raw.split(':').map((segment) => Number(segment));

  if (segments.some((segment) => !Number.isFinite(segment) || segment < 0)) {
    return null;
  }

  if (segments.length === 2) {
    const [minutes, seconds] = segments;
    return minutes * 60 + seconds;
  }

  if (segments.length === 3) {
    const [hours, minutes, seconds] = segments;
    return hours * 3600 + minutes * 60 + seconds;
  }

  return null;
}

function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const remainingSeconds = clamped % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function normalizeClock(raw: string): string | null {
  const seconds = parseClockSeconds(raw.trim());

  if (seconds === null) {
    return null;
  }

  return formatClock(seconds);
}

function extractBaseClock(pgn: string): string | null {
  const match = /\[TimeControl "([^"]+)"\]/.exec(pgn);

  if (!match?.[1]) {
    return null;
  }

  const raw = match[1].trim();

  if (!raw || raw.includes('/')) {
    return null;
  }

  const baseSeconds = Number(raw.split('+')[0]);

  if (!Number.isFinite(baseSeconds) || baseSeconds <= 0) {
    return null;
  }

  return formatClock(baseSeconds);
}

function extractClockAnnotations(pgn: string): Array<string | null> {
  return [...pgn.matchAll(/\[%clk\s+([0-9:]+)\]/g)].map((entry) => normalizeClock(entry[1] ?? ''));
}

export function buildReplayFromPgn(pgn: string): ReplayGame {
  const parsed = new Chess();
  parsed.loadPgn(pgn);
  const headers = parsed.header();

  const verbose = parsed.history({ verbose: true });

  const replay = headers.FEN ? new Chess(headers.FEN) : new Chess();
  const fens = [replay.fen()];
  const baseClock = extractBaseClock(pgn);
  const clockAnnotations = extractClockAnnotations(pgn);
  const clocksByPly: ReplayClockState[] = [{ white: baseClock, black: baseClock }];

  const moves: ReplayMove[] = verbose.map((move, idx) => {
    const fenBefore = replay.fen();

    replay.move(move);

    const fenAfter = replay.fen();
    const uci = `${move.from}${move.to}${move.promotion ?? ''}`;

    fens.push(fenAfter);

    const previousClock = clocksByPly[idx] ?? clocksByPly[Math.max(0, clocksByPly.length - 1)] ?? { white: null, black: null };
    const nextClock: ReplayClockState = { ...previousClock };
    const annotatedClock = clockAnnotations[idx] ?? null;

    if (annotatedClock) {
      if (move.color === 'w') {
        nextClock.white = annotatedClock;
      } else {
        nextClock.black = annotatedClock;
      }
    }

    clocksByPly.push(nextClock);

    return {
      ply: idx + 1,
      san: move.san,
      uci,
      fenBefore,
      fenAfter,
      turn: move.color === 'w' ? 'white' : 'black',
    };
  });

  return {
    fens,
    moves,
    clocksByPly,
  };
}
