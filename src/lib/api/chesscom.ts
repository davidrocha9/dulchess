import { parseChessComGame, type ChessComGamePayload } from '@/lib/chess/pgn';
import type { ImportWindow, ImportedGame } from '@/types';

interface ArchiveMonthResponse {
  games: ChessComGamePayload[];
}

interface ArchivesResponse {
  archives: string[];
}

export interface ChessComProfile {
  username: string;
  avatar: string | null;
  countryCode: string | null;
}

export async function fetchUserGames(
  username: string,
  monthsBack: ImportWindow = 3,
): Promise<ImportedGame[]> {
  const normalized = username.trim().toLowerCase();

  if (!normalized) {
    return [];
  }

  const targets =
    monthsBack === 'all'
      ? await getAllArchiveMonthPairs(normalized)
      : getRecentMonthPairs(monthsBack);

  return fetchGamesForTargets(normalized, targets);
}

export async function fetchUserGamesSince(
  username: string,
  sinceIsoDate: string,
): Promise<ImportedGame[]> {
  const normalized = username.trim().toLowerCase();

  if (!normalized) {
    return [];
  }

  const since = new Date(sinceIsoDate);

  if (Number.isNaN(since.getTime())) {
    return fetchUserGames(normalized, 'all');
  }

  const sinceYear = since.getUTCFullYear();
  const sinceMonth = since.getUTCMonth() + 1;

  const archives = await getAllArchiveMonthPairs(normalized);
  const targets = archives.filter(
    ({ year, month }) => year > sinceYear || (year === sinceYear && month >= sinceMonth),
  );

  if (targets.length === 0) {
    return [];
  }

  return fetchGamesForTargets(normalized, targets);
}

async function fetchGamesForTargets(
  username: string,
  targets: Array<{ year: number; month: number }>,
): Promise<ImportedGame[]> {
  const settled = await Promise.allSettled(
    targets.map(async ({ year, month }) => {
      const response = await fetch(
        `https://api.chess.com/pub/player/${username}/games/${year}/${month.toString().padStart(2, '0')}`,
      );

      if (!response.ok) {
        throw new Error(`Failed archive ${year}-${month}`);
      }

      return (await response.json()) as ArchiveMonthResponse;
    }),
  );

  const games: ImportedGame[] = [];

  for (const outcome of settled) {
    if (outcome.status !== 'fulfilled') {
      continue;
    }

    for (const item of outcome.value.games) {
      const parsed = parseChessComGame(item, username);

      if (parsed) {
        games.push(parsed);
      }
    }
  }

  return games.sort((a, b) => b.playedAt.localeCompare(a.playedAt));
}

function getRecentMonthPairs(monthsBack: 1 | 2 | 3): Array<{ year: number; month: number }> {
  const now = new Date();
  const months: Array<{ year: number; month: number }> = [];

  for (let idx = 0; idx < monthsBack; idx += 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - idx, 1));

    months.push({
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
    });
  }

  return months;
}

async function getAllArchiveMonthPairs(username: string): Promise<Array<{ year: number; month: number }>> {
  const response = await fetch(`https://api.chess.com/pub/player/${username}/games/archives`);

  if (!response.ok) {
    throw new Error('Failed to fetch archive list.');
  }

  const payload = (await response.json()) as ArchivesResponse;

  return payload.archives
    .map((url) => {
      const match = /\/games\/(\d{4})\/(\d{2})$/.exec(url);

      if (!match) {
        return null;
      }

      return {
        year: Number(match[1]),
        month: Number(match[2]),
      };
    })
    .filter((entry): entry is { year: number; month: number } => entry !== null);
}

export async function fetchUserProfile(username: string): Promise<ChessComProfile | null> {
  const normalized = username.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  const response = await fetch(`https://api.chess.com/pub/player/${normalized}`);

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as { username?: string; avatar?: string; country?: string };
  const countryCodeMatch = /\/country\/([A-Za-z]{2})\/?$/.exec(payload.country ?? '');

  return {
    username: payload.username ?? normalized,
    avatar: payload.avatar ?? null,
    countryCode: countryCodeMatch ? countryCodeMatch[1].toUpperCase() : null,
  };
}
