import { Chess } from 'chess.js';

import { fetchUserGames, fetchUserGamesSince } from '@/lib/api/chesscom';
import { db } from '@/store/db';
import type {
  GameFilters,
  GameListItem,
  GamePaginationOptions,
  ImportWindow,
  ImportSummary,
  ImportedGame,
  PaginatedGames,
  TimeControlCategory,
} from '@/types';

export interface RatingPoint {
  date: string;
  rating: number;
}

export interface RatingHistory {
  timeControl: TimeControlCategory;
  data: RatingPoint[];
  currentRating: number | null;
}

export async function importGames(username: string, monthsBack: ImportWindow): Promise<ImportSummary> {
  const normalized = username.trim().toLowerCase();

  if (!normalized) {
    throw new Error('Username is required.');
  }

  const fetched = await fetchUserGames(normalized, monthsBack);
  const { imported, skipped } = await mergeGames(fetched);

  return {
    username: normalized,
    requestedMonths: monthsBack,
    imported,
    skipped,
    failed: fetched.length - imported - skipped,
  };
}

export async function syncLatestGames(username: string): Promise<ImportSummary> {
  const normalized = username.trim().toLowerCase();

  if (!normalized) {
    throw new Error('Username is required.');
  }

  const latestStored = await db.games
    .orderBy('playedAt')
    .reverse()
    .filter((game) => game.username === normalized)
    .first();

  const requestedMonths = latestStored ? deriveRequestedWindow(latestStored.playedAt) : 'all';

  const fetched = latestStored
    ? await fetchUserGamesSince(normalized, latestStored.playedAt)
    : await fetchUserGames(normalized, 'all');

  const { imported, skipped } = await mergeGames(fetched);

  return {
    username: normalized,
    requestedMonths,
    imported,
    skipped,
    failed: fetched.length - imported - skipped,
  };
}

export async function getGames(filters: GameFilters = {}): Promise<GameListItem[]> {
  const games = await buildFilteredGamesCollection(filters).toArray();
  return toGameListItems(games);
}

export async function getGamesPage(
  filters: GameFilters = {},
  options: GamePaginationOptions = {},
): Promise<PaginatedGames> {
  const pageSize = clampPageSize(options.pageSize ?? 25);
  const requestedPage = normalizePageNumber(options.page ?? 1);
  const total = await buildFilteredGamesCollection(filters).count();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * pageSize;

  const games = await buildFilteredGamesCollection(filters).offset(offset).limit(pageSize).toArray();
  const items = toGameListItems(games);

  return { items, total, page, pageSize, totalPages };
}

export async function getUserGames(username: string): Promise<ImportedGame[]> {
  const normalized = username.trim().toLowerCase();

  if (!normalized) {
    return [];
  }

  const games = await db.games.where('username').equals(normalized).toArray();

  return games.sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());
}

export async function getGameById(gameId: string): Promise<ImportedGame | undefined> {
  return db.games.get(gameId);
}

async function mergeGames(games: ImportedGame[]): Promise<{ imported: number; skipped: number }> {
  let imported = 0;
  let skipped = 0;

  await db.transaction('rw', db.games, async () => {
    for (const game of games) {
      const existing = await db.games.get(game.id);

      if (existing?.pgn === game.pgn && existing.playedAt === game.playedAt) {
        skipped += 1;
        continue;
      }

      await db.games.put(game);
      imported += 1;
    }
  });

  return { imported, skipped };
}

function deriveRequestedWindow(lastPlayedAt: string): ImportWindow {
  const last = new Date(lastPlayedAt);

  if (Number.isNaN(last.getTime())) {
    return 'all';
  }

  const now = new Date();
  const monthDelta =
    (now.getUTCFullYear() - last.getUTCFullYear()) * 12 + (now.getUTCMonth() - last.getUTCMonth());
  const windowMonths = Math.max(1, monthDelta + 1);

  if (windowMonths <= 1) return 1;
  if (windowMonths <= 2) return 2;
  if (windowMonths <= 3) return 3;

  return 'all';
}

function getMoveCount(game: ImportedGame): number {
  try {
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    return chess.history().length;
  } catch {
    return 0;
  }
}

function toGameListItems(games: ImportedGame[]): GameListItem[] {
  return games.map((game) => ({
    ...game,
    moveCount: getMoveCount(game),
  }));
}

function buildFilteredGamesCollection(filters: GameFilters) {
  const { username, playerColor = 'all', timeControl = 'all' } = filters;
  const normalizedUsername = username?.trim().toLowerCase();
  const hasUsernameFilter = Boolean(normalizedUsername);

  return db.games
    .orderBy('playedAt')
    .reverse()
    .filter((game) => {
      if (hasUsernameFilter) {
        const query = normalizedUsername!;
        const matchesImportedUser = game.username.toLowerCase().includes(query);
        const matchesOpponent = game.opponent.toLowerCase().includes(query);

        if (!matchesImportedUser && !matchesOpponent) {
          return false;
        }
      }

      if (playerColor !== 'all' && game.playerColor !== playerColor) {
        return false;
      }

      if (timeControl !== 'all' && game.timeControl !== timeControl) {
        return false;
      }

      return true;
    });
}

function normalizePageNumber(value: number): number {
  if (!Number.isFinite(value) || value < 1) {
    return 1;
  }

  return Math.floor(value);
}

function clampPageSize(value: number): number {
  if (!Number.isFinite(value) || value < 1) {
    return 25;
  }

  return Math.min(100, Math.floor(value));
}

export async function getRatingHistory(username: string): Promise<RatingHistory[]> {
  const normalized = username.trim().toLowerCase();

  const games = await db.games
    .where('username')
    .equals(normalized)
    .filter((game) => game.playerRating !== undefined)
    .toArray();

  const timeControls: TimeControlCategory[] = ['bullet', 'blitz', 'rapid', 'daily'];

  return timeControls.map((timeControl) => {
    const controlGames = games
      .filter((game) => game.timeControl === timeControl)
      .sort((a, b) => new Date(a.playedAt).getTime() - new Date(b.playedAt).getTime());

    const data: RatingPoint[] = controlGames.map((game) => ({
      date: game.playedAt,
      rating: game.playerRating!,
    }));

    const currentRating = data.length > 0 ? data[data.length - 1].rating : null;

    return {
      timeControl,
      data,
      currentRating,
    };
  });
}
