import { describe, expect, it } from 'vitest';

import { deriveTimeControl, parseChessComGame } from '@/lib/chess/pgn';

const SAMPLE_PGN = `[Event "Rated Blitz game"]
[Site "https://www.chess.com/game/live/123456"]
[Date "2026.02.01"]
[UTCDate "2026.02.01"]
[UTCTime "12:00:00"]
[White "testuser"]
[Black "opponent"]
[Result "1-0"]
[TimeControl "300+0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0`;

const UNRATED_PGN = `[Event "Unrated Blitz game"]
[Site "https://www.chess.com/game/live/123457"]
[Date "2026.02.03"]
[UTCDate "2026.02.03"]
[UTCTime "12:00:00"]
[White "testuser"]
[Black "opponent"]
[Result "0-1"]
[TimeControl "300+0"]

1. e4 e5 2. Nf3 Nc6 0-1`;

describe('deriveTimeControl', () => {
  it('maps known controls', () => {
    expect(deriveTimeControl('60+0')).toBe('bullet');
    expect(deriveTimeControl('300+0')).toBe('blitz');
    expect(deriveTimeControl('900+10')).toBe('rapid');
    expect(deriveTimeControl('1/259200')).toBe('daily');
  });
});

describe('parseChessComGame', () => {
  it('extracts metadata for the requested username', () => {
    const parsed = parseChessComGame(
      {
        pgn: SAMPLE_PGN,
        uuid: 'abc-123',
        end_time: 1_706_788_800,
        time_control: '300+0',
      },
      'testuser',
    );

    expect(parsed).toBeTruthy();
    expect(parsed?.opponent).toBe('opponent');
    expect(parsed?.playerColor).toBe('white');
    expect(parsed?.result).toBe('win');
    expect(parsed?.isRated).toBe(true);
    expect(parsed?.timeControl).toBe('blitz');
  });

  it('marks unrated games from event header', () => {
    const parsed = parseChessComGame(
      {
        pgn: UNRATED_PGN,
        uuid: 'unrated-game',
        end_time: 1_706_788_800,
        time_control: '300+0',
      },
      'testuser',
    );

    expect(parsed).toBeTruthy();
    expect(parsed?.isRated).toBe(false);
  });

  it('returns null when username is not in game headers', () => {
    const parsed = parseChessComGame({ pgn: SAMPLE_PGN }, 'someone_else');
    expect(parsed).toBeNull();
  });
});
