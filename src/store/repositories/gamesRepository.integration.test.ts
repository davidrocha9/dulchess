import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clearAllData, db } from '@/store/db';
import { getGames, getGamesPage, importGames, syncLatestGames } from '@/store/repositories';

const PGN = `[Event "Rated Blitz game"]
[Site "https://www.chess.com/game/live/123456"]
[Date "2026.02.01"]
[UTCDate "2026.02.01"]
[UTCTime "12:00:00"]
[White "testuser"]
[Black "opponent"]
[Result "1-0"]
[TimeControl "300+0"]

1. e4 e5 2. Nf3 Nc6 1-0`;

const PGN_NEWER = `[Event "Rated Blitz game"]
[Site "https://www.chess.com/game/live/654321"]
[Date "2026.02.15"]
[UTCDate "2026.02.15"]
[UTCTime "12:00:00"]
[White "testuser"]
[Black "opponent2"]
[Result "1-0"]
[TimeControl "300+0"]

1. d4 d5 2. c4 e6 1-0`;

describe('gamesRepository integration', () => {
  beforeEach(async () => {
    await clearAllData();
    vi.restoreAllMocks();
  });

  it('imports games and lists them with metadata', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          games: [{ pgn: PGN, uuid: 'game-a', end_time: 1_706_788_800, time_control: '300+0' }],
        }),
      }),
    );

    const summary = await importGames('testuser', 1);

    expect(summary.imported).toBe(1);

    const games = await getGames({ username: 'testuser' });

    expect(games).toHaveLength(1);
    expect(games[0]?.opponent).toBe('opponent');
    expect(games[0]?.timeControl).toBe('blitz');
  });

  it('syncs latest games incrementally from the latest stored game date', async () => {
    await db.games.put({
      id: 'existing-game',
      username: 'testuser',
      opponent: 'opponent',
      result: 'win',
      timeControl: 'blitz',
      playedAt: '2026-02-01T12:00:00.000Z',
      playerColor: 'white',
      pgn: PGN,
      initialFen: 'start',
      playerRating: 700,
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith('/games/archives')) {
        return {
          ok: true,
          json: async () => ({
            archives: [
              'https://api.chess.com/pub/player/testuser/games/2026/01',
              'https://api.chess.com/pub/player/testuser/games/2026/02',
            ],
          }),
        };
      }

      if (url.endsWith('/games/2026/02')) {
        return {
          ok: true,
          json: async () => ({
            games: [{ pgn: PGN_NEWER, uuid: 'game-b', end_time: 1_707_998_400, time_control: '300+0' }],
          }),
        };
      }

      return {
        ok: true,
        json: async () => ({ games: [] }),
      };
    });

    vi.stubGlobal('fetch', fetchMock);

    const summary = await syncLatestGames('testuser');
    const games = await getGames({ username: 'testuser' });

    expect(summary.imported).toBe(1);
    expect(summary.skipped).toBe(0);
    expect(games).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.chess.com/pub/player/testuser/games/archives',
    );

    const calledUrls = fetchMock.mock.calls.map((args) => String(args[0]));
    expect(calledUrls).toContain('https://api.chess.com/pub/player/testuser/games/2026/02');
    expect(calledUrls).not.toContain('https://api.chess.com/pub/player/testuser/games/2026/01');
  });

  it('returns paginated games without loading all rows at once', async () => {
    const now = Date.now();

    const records = Array.from({ length: 40 }, (_, index) => ({
      id: `game-${index + 1}`,
      username: 'testuser',
      opponent: `opponent-${index + 1}`,
      result: index % 2 === 0 ? ('win' as const) : ('loss' as const),
      timeControl: 'blitz' as const,
      playedAt: new Date(now - index * 60_000).toISOString(),
      playerColor: index % 2 === 0 ? ('white' as const) : ('black' as const),
      pgn: PGN,
      initialFen: 'start',
      playerRating: 700 + index,
    }));

    await db.games.bulkPut(records);

    const page1 = await getGamesPage({ username: 'testuser' }, { page: 1, pageSize: 10 });
    const page4 = await getGamesPage({ username: 'testuser' }, { page: 4, pageSize: 10 });

    expect(page1.total).toBe(40);
    expect(page1.totalPages).toBe(4);
    expect(page1.items).toHaveLength(10);
    expect(page4.items).toHaveLength(10);
    expect(page1.items[0]?.id).toBe('game-1');
    expect(page4.items[0]?.id).toBe('game-31');
  });
});
