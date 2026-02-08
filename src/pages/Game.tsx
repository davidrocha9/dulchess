import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowsRightLeftIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardDocumentIcon,
  Cog6ToothIcon,
  CpuChipIcon,
  EllipsisVerticalIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { Link, useParams } from 'react-router-dom';

import { Board } from '@/components/Board';
import { EvalBar } from '@/components/EvalBar';
import { MoveList } from '@/components/MoveList';
import { fetchUserProfile } from '@/lib/api/chesscom';
import { buildReplayFromPgn, type ReplayGame } from '@/lib/chess/replay';
import {
  analyzeGame,
  generatePuzzles,
  getAnalysisForGame,
  getGameById,
  type AnalyzeGameProgress,
} from '@/store/repositories';
import type { ImportedGame, MoveAnalysis, PlayerColor } from '@/types';

interface PlayerSnapshot {
  name: string;
  rating: string;
  color: PlayerColor;
}

interface PlayerCountryCodes {
  white: string | null;
  black: string | null;
}

type ReviewTab = 'report' | 'analysis' | 'settings';

interface BoardPreset {
  id: string;
  name: string;
  light: string;
  dark: string;
}

const BOARD_PRESETS: BoardPreset[] = [
  { id: 'green', name: 'Green', light: '#EEEED2', dark: '#769656' },
  { id: 'grey', name: 'Grey', light: '#E5E7EB', dark: '#9CA3AF' },
  { id: 'blue', name: 'Blue', light: '#DBEAFE', dark: '#4E79A7' },
  { id: 'light-wood', name: 'Light Wood', light: '#E9C58B', dark: '#B58E5A' },
  { id: 'dark-wood', name: 'Dark Wood', light: '#D2B48C', dark: '#8B5A2B' },
  { id: 'dark-blue', name: 'Dark Blue', light: '#D1D5DB', dark: '#374151' },
];

const PIECE_PRESETS = [
  'Alpha Wood',
  'Maestro',
  'Smart',
  'Staunty Wood',
  'Governor',
  'Companion',
  'Echiquier Ink',
  'Fresca',
];

function readPgnTag(pgn: string, tag: string): string | null {
  const match = new RegExp(`\\[${tag} "([^"]+)"\\]`).exec(pgn);
  return match?.[1] ?? null;
}

function normalizeCountryCode(raw: string | null): string | null {
  if (!raw) {
    return null;
  }

  const value = raw.trim();

  if (!value) {
    return null;
  }

  const directCode = /^[A-Za-z]{2}$/.exec(value);

  if (directCode) {
    return directCode[0].toUpperCase();
  }

  const countryFromUrl = /\/country\/([A-Za-z]{2})\/?$/.exec(value);

  if (!countryFromUrl) {
    return null;
  }

  return countryFromUrl[1].toUpperCase();
}

function countryCodeToFlag(countryCode: string | null): string | null {
  if (!countryCode || !/^[A-Z]{2}$/.test(countryCode)) {
    return null;
  }

  const codePoints = [...countryCode].map((character) => 127397 + character.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

function getPlayers(game: ImportedGame): { white: PlayerSnapshot; black: PlayerSnapshot } {
  const whiteName = readPgnTag(game.pgn, 'White') ?? (game.playerColor === 'white' ? game.username : game.opponent);
  const blackName = readPgnTag(game.pgn, 'Black') ?? (game.playerColor === 'black' ? game.username : game.opponent);

  const whiteRating = readPgnTag(game.pgn, 'WhiteElo') ?? '—';
  const blackRating = readPgnTag(game.pgn, 'BlackElo') ?? '—';

  return {
    white: { name: whiteName, rating: whiteRating, color: 'white' },
    black: { name: blackName, rating: blackRating, color: 'black' },
  };
}

function toTitleCase(label: string): string {
  return label.slice(0, 1).toUpperCase() + label.slice(1);
}

function getTurnFromFen(fen: string): PlayerColor {
  return fen.split(' ')[1] === 'b' ? 'black' : 'white';
}

function cpToWinChance(cp: number): number {
  const bounded = Math.max(-2000, Math.min(2000, cp));
  const chance = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * bounded)) - 1);
  return Math.max(0, Math.min(100, chance));
}

function moveAccuracyFromEvals(bestEvalCp: number, playedEvalCp: number): number {
  const bestWinChance = cpToWinChance(bestEvalCp);
  const playedWinChance = cpToWinChance(playedEvalCp);
  const winChanceLoss = Math.max(0, bestWinChance - playedWinChance);
  const accuracy = 103.1668 * Math.exp(-0.04354 * winChanceLoss) - 3.1669;

  return Math.max(0, Math.min(100, accuracy));
}

type PhaseKey = 'opening' | 'middlegame' | 'endgame';

function toPhaseForPly(ply: number, totalPly: number): PhaseKey {
  if (ply <= 20) {
    return 'opening';
  }

  if (ply <= Math.max(40, Math.round(totalPly * 0.75))) {
    return 'middlegame';
  }

  return 'endgame';
}

function toPhaseBadge(accuracy: number | null): { label: string; tone: string } {
  if (accuracy === null) {
    return { label: '-', tone: 'text-[var(--review-muted)]' };
  }

  if (accuracy >= 90) {
    return { label: '!!', tone: 'text-emerald-500' };
  }

  if (accuracy >= 78) {
    return { label: '!', tone: 'text-sky-500' };
  }

  if (accuracy >= 62) {
    return { label: '★', tone: 'text-lime-500' };
  }

  if (accuracy >= 48) {
    return { label: '?', tone: 'text-amber-500' };
  }

  return { label: '??', tone: 'text-rose-500' };
}

function renderProgressLabel(progress: AnalyzeGameProgress | null): string {
  if (!progress) {
    return 'Ready to analyze this game.';
  }

  if (progress.phase === 'preparing') {
    return 'Preparing engine and move queue...';
  }

  if (progress.phase === 'saving') {
    return 'Saving analysis results...';
  }

  if (progress.phase === 'complete') {
    return 'Analysis complete.';
  }

  const depthLabel = progress.currentDepth ? ` · depth ${progress.currentDepth}` : '';
  const moveLabel = progress.currentPly ? `Move ${progress.currentPly}` : 'Current move';
  return `${moveLabel} · ${progress.completedMoves}/${progress.totalMoves}${depthLabel}`;
}

function ReplayLoadingShell() {
  return (
    <section className="mx-auto w-full max-w-[1400px] p-4 md:p-5">
      <div className="grid min-h-[calc(100vh-120px)] gap-4 xl:grid-cols-[minmax(0,1fr),360px]">
        <div className="rounded-2xl border border-[var(--review-border)] bg-[var(--review-bg)] p-4">
          <div className="review-skeleton h-10 rounded-lg" />
          <div className="mt-4 grid gap-3 md:grid-cols-[auto,1fr]">
            <div className="review-skeleton h-[520px] w-10 rounded-full" />
            <div className="review-skeleton aspect-square w-full rounded-xl" />
          </div>
          <div className="mt-4 grid gap-2">
            <div className="review-skeleton h-11 rounded-lg" />
            <div className="review-skeleton h-11 rounded-lg" />
          </div>
        </div>

        <aside className="rounded-2xl border border-[var(--review-border)] bg-[var(--review-panel)] p-4">
          <div className="review-skeleton h-8 w-2/3 rounded-md" />
          <div className="mt-3 review-skeleton h-16 rounded-xl" />
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="review-skeleton h-20 rounded-lg" />
            <div className="review-skeleton h-20 rounded-lg" />
            <div className="review-skeleton h-20 rounded-lg" />
          </div>
          <div className="mt-4 review-skeleton h-[420px] rounded-xl" />
        </aside>
      </div>
    </section>
  );
}

export function GamePage() {
  const { gameId = '' } = useParams();

  const [game, setGame] = useState<ImportedGame | null>(null);
  const [replay, setReplay] = useState<ReplayGame | null>(null);
  const [analysisRows, setAnalysisRows] = useState<MoveAnalysis[]>([]);

  const [loadingGame, setLoadingGame] = useState(true);
  const [replayLoading, setReplayLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentPly, setCurrentPly] = useState(0);
  const [orientation, setOrientation] = useState<PlayerColor>('white');
  const [reviewTab, setReviewTab] = useState<ReviewTab>('report');
  const [boardPresetId, setBoardPresetId] = useState<string>(() => localStorage.getItem('dulchess-board-preset') ?? 'dark-blue');
  const [piecePresetId, setPiecePresetId] = useState<string>(() => localStorage.getItem('dulchess-piece-preset') ?? 'alpha-wood');

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState<AnalyzeGameProgress | null>(null);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);
  const [puzzleMessage, setPuzzleMessage] = useState<string | null>(null);
  const [playerCountryCodes, setPlayerCountryCodes] = useState<PlayerCountryCodes>({
    white: null,
    black: null,
  });
  const autoAnalysisGameIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoadingGame(true);
      setError(null);
      autoAnalysisGameIdRef.current = null;
      setReplay(null);
      setAnalysisMessage(null);
      setPuzzleMessage(null);
      setAnalysisProgress(null);

      try {
        const loadedGame = await getGameById(gameId);

        if (!loadedGame) {
          throw new Error('Game not found.');
        }

        const loadedAnalysis = await getAnalysisForGame(gameId);

        if (!active) {
          return;
        }

        setGame(loadedGame);
        setOrientation(loadedGame.playerColor);
        setAnalysisRows(loadedAnalysis);
        setCurrentPly(0);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load game.');
        }
      } finally {
        if (active) {
          setLoadingGame(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [gameId]);

  useEffect(() => {
    if (!game) {
      setReplay(null);
      setReplayLoading(false);
      return;
    }

    setReplayLoading(true);

    const timer = window.setTimeout(() => {
      try {
        setReplay(buildReplayFromPgn(game.pgn));
      } catch {
        setError('Could not parse this PGN for replay.');
        setReplay(null);
      } finally {
        setReplayLoading(false);
      }
    }, 120);

    return () => {
      window.clearTimeout(timer);
    };
  }, [game]);

  useEffect(() => {
    localStorage.setItem('dulchess-board-preset', boardPresetId);
  }, [boardPresetId]);

  useEffect(() => {
    localStorage.setItem('dulchess-piece-preset', piecePresetId);
  }, [piecePresetId]);

  useEffect(() => {
    if (!game) {
      setPlayerCountryCodes({ white: null, black: null });
      return;
    }

    let active = true;
    const whiteFromTag = normalizeCountryCode(readPgnTag(game.pgn, 'WhiteCountry'));
    const blackFromTag = normalizeCountryCode(readPgnTag(game.pgn, 'BlackCountry'));

    setPlayerCountryCodes({
      white: whiteFromTag,
      black: blackFromTag,
    });

    const loadCountryCode = async (username: string): Promise<string | null> => {
      const normalizedUsername = username.trim().toLowerCase();

      if (!normalizedUsername) {
        return null;
      }

      const storageKey = `dulchess-country-code:${normalizedUsername}`;
      const cached = localStorage.getItem(storageKey);

      if (cached) {
        return normalizeCountryCode(cached);
      }

      const profile = await fetchUserProfile(normalizedUsername);
      const countryCode = normalizeCountryCode(profile?.countryCode ?? null);

      if (countryCode) {
        localStorage.setItem(storageKey, countryCode);
      }

      return countryCode;
    };

    const loadMissing = async () => {
      const headers = getPlayers(game);

      const [whiteResolved, blackResolved] = await Promise.all([
        whiteFromTag ? Promise.resolve(whiteFromTag) : loadCountryCode(headers.white.name),
        blackFromTag ? Promise.resolve(blackFromTag) : loadCountryCode(headers.black.name),
      ]);

      if (!active) {
        return;
      }

      setPlayerCountryCodes({
        white: whiteResolved,
        black: blackResolved,
      });
    };

    void loadMissing();

    return () => {
      active = false;
    };
  }, [game]);

  const analysisMap = useMemo(() => new Map(analysisRows.map((row) => [row.ply, row])), [analysisRows]);

  const currentFen = replay?.fens[currentPly] ?? game?.initialFen ?? 'start';
  const latestAnalysis = useMemo(() => {
    if (analysisRows.length === 0) {
      return null;
    }

    for (let index = analysisRows.length - 1; index >= 0; index -= 1) {
      if (analysisRows[index].ply <= currentPly) {
        return analysisRows[index];
      }
    }

    return null;
  }, [analysisRows, currentPly]);
  const currentWhiteEvalCp = useMemo(() => {
    if (!game || !latestAnalysis) {
      return null;
    }

    return game.playerColor === 'white' ? latestAnalysis.playedEvalCp : -latestAnalysis.playedEvalCp;
  }, [game, latestAnalysis]);
  const lastMoveUci = currentPly > 0 ? replay?.moves[currentPly - 1]?.uci : undefined;

  const moveItems = useMemo(() => {
    if (!replay) {
      return [];
    }

    return replay.moves.map((move) => ({
      ply: move.ply,
      san: move.san,
      label: analysisMap.get(move.ply)?.label,
    }));
  }, [analysisMap, replay]);

  const players = useMemo(() => (game ? getPlayers(game) : null), [game]);
  const clocksAtCurrentPly = useMemo(() => replay?.clocksByPly[currentPly] ?? null, [currentPly, replay]);
  const flagByColor = useMemo(
    () => ({
      white: countryCodeToFlag(playerCountryCodes.white),
      black: countryCodeToFlag(playerCountryCodes.black),
    }),
    [playerCountryCodes.black, playerCountryCodes.white],
  );

  const topPlayer = useMemo(() => {
    if (!players) {
      return null;
    }

    return orientation === 'white' ? players.black : players.white;
  }, [orientation, players]);

  const bottomPlayer = useMemo(() => {
    if (!players) {
      return null;
    }

    return orientation === 'white' ? players.white : players.black;
  }, [orientation, players]);

  const topClock = useMemo(() => {
    if (!topPlayer) {
      return '--:--';
    }

    return topPlayer.color === 'white' ? (clocksAtCurrentPly?.white ?? '--:--') : (clocksAtCurrentPly?.black ?? '--:--');
  }, [clocksAtCurrentPly?.black, clocksAtCurrentPly?.white, topPlayer]);

  const bottomClock = useMemo(() => {
    if (!bottomPlayer) {
      return '--:--';
    }

    return bottomPlayer.color === 'white'
      ? (clocksAtCurrentPly?.white ?? '--:--')
      : (clocksAtCurrentPly?.black ?? '--:--');
  }, [bottomPlayer, clocksAtCurrentPly?.black, clocksAtCurrentPly?.white]);

  const playerAnalysisRows = useMemo(() => {
    if (!game) {
      return [];
    }

    return analysisRows.filter((row) => getTurnFromFen(row.fenBefore) === game.playerColor);
  }, [analysisRows, game]);

  const accuracyByColor = useMemo(() => {
    const stats: Record<PlayerColor, { totalAccuracy: number; count: number }> = {
      white: { totalAccuracy: 0, count: 0 },
      black: { totalAccuracy: 0, count: 0 },
    };

    for (const row of analysisRows) {
      const turn = getTurnFromFen(row.fenBefore);
      stats[turn].totalAccuracy += moveAccuracyFromEvals(row.bestEvalCp, row.playedEvalCp);
      stats[turn].count += 1;
    }

    const white =
      stats.white.count === 0
        ? null
        : Number((stats.white.totalAccuracy / stats.white.count).toFixed(1));
    const black =
      stats.black.count === 0
        ? null
        : Number((stats.black.totalAccuracy / stats.black.count).toFixed(1));

    return { white, black };
  }, [analysisRows]);

  const reportAccuracyByColor = useMemo(
    () => ({
      white: accuracyByColor.white === null ? '--' : accuracyByColor.white.toFixed(1),
      black: accuracyByColor.black === null ? '--' : accuracyByColor.black.toFixed(1),
    }),
    [accuracyByColor.black, accuracyByColor.white],
  );

  const gameRatingByColor = useMemo(
    () => ({
      white: accuracyByColor.white === null ? '--' : String(Math.round(accuracyByColor.white * 2)),
      black: accuracyByColor.black === null ? '--' : String(Math.round(accuracyByColor.black * 2)),
    }),
    [accuracyByColor.black, accuracyByColor.white],
  );

  const labelCountsByColor = useMemo(() => {
    const totals = {
      white: { ok: 0, inaccuracy: 0, mistake: 0, blunder: 0 },
      black: { ok: 0, inaccuracy: 0, mistake: 0, blunder: 0 },
    };

    for (const row of analysisRows) {
      const turn = getTurnFromFen(row.fenBefore);
      totals[turn][row.label] += 1;
    }

    return totals;
  }, [analysisRows]);

  const qualityRows = useMemo(
    () => [
      { label: 'Brilliant', icon: '!!', tone: 'text-emerald-500', white: 0, black: 0 },
      { label: 'Excellent', icon: '!', tone: 'text-sky-500', white: 0, black: 0 },
      { label: 'Best', icon: '★', tone: 'text-lime-500', white: labelCountsByColor.white.ok, black: labelCountsByColor.black.ok },
      { label: 'Mistake', icon: '?', tone: 'text-amber-500', white: labelCountsByColor.white.mistake, black: labelCountsByColor.black.mistake },
      {
        label: 'Miss',
        icon: '✖',
        tone: 'text-orange-500',
        white: labelCountsByColor.white.inaccuracy,
        black: labelCountsByColor.black.inaccuracy,
      },
      { label: 'Blunder', icon: '??', tone: 'text-rose-500', white: labelCountsByColor.white.blunder, black: labelCountsByColor.black.blunder },
    ],
    [labelCountsByColor.black.blunder, labelCountsByColor.black.inaccuracy, labelCountsByColor.black.mistake, labelCountsByColor.black.ok, labelCountsByColor.white.blunder, labelCountsByColor.white.inaccuracy, labelCountsByColor.white.mistake, labelCountsByColor.white.ok],
  );

  const notableMistakes = useMemo(
    () => playerAnalysisRows.filter((row) => row.label !== 'ok'),
    [playerAnalysisRows],
  );

  const phaseAccuracyByColor = useMemo(() => {
    const totalPly = replay?.moves.length ?? 0;
    const raw: Record<PlayerColor, Record<PhaseKey, { accuracy: number; count: number }>> = {
      white: {
        opening: { accuracy: 0, count: 0 },
        middlegame: { accuracy: 0, count: 0 },
        endgame: { accuracy: 0, count: 0 },
      },
      black: {
        opening: { accuracy: 0, count: 0 },
        middlegame: { accuracy: 0, count: 0 },
        endgame: { accuracy: 0, count: 0 },
      },
    };

    for (const row of analysisRows) {
      const turn = getTurnFromFen(row.fenBefore);
      const phase = toPhaseForPly(row.ply, totalPly);
      raw[turn][phase].accuracy += moveAccuracyFromEvals(row.bestEvalCp, row.playedEvalCp);
      raw[turn][phase].count += 1;
    }

    const toAccuracy = (value: { accuracy: number; count: number }): number | null => {
      if (value.count === 0) {
        return null;
      }

      return Number((value.accuracy / value.count).toFixed(1));
    };

    return {
      white: {
        opening: toAccuracy(raw.white.opening),
        middlegame: toAccuracy(raw.white.middlegame),
        endgame: toAccuracy(raw.white.endgame),
      },
      black: {
        opening: toAccuracy(raw.black.opening),
        middlegame: toAccuracy(raw.black.middlegame),
        endgame: toAccuracy(raw.black.endgame),
      },
    };
  }, [analysisRows, replay?.moves.length]);

  const analysisPercent = useMemo(() => {
    if (!analysisProgress || analysisProgress.totalMoves <= 0) {
      return analyzing ? 8 : 0;
    }

    return Math.max(0, Math.min(100, Math.round((analysisProgress.completedMoves / analysisProgress.totalMoves) * 100)));
  }, [analysisProgress, analyzing]);

  const reportSparklinePoints = useMemo(() => {
    if (analysisRows.length === 0) {
      return '';
    }

    const windowed = analysisRows.slice(-48);

    return windowed
      .map((row, index) => {
        const x = windowed.length === 1 ? 0 : (index / (windowed.length - 1)) * 100;
        const turn = getTurnFromFen(row.fenBefore);
        const whiteEvalCp = turn === 'white' ? row.playedEvalCp : -row.playedEvalCp;
        const boundedCp = Math.max(-700, Math.min(700, whiteEvalCp));
        const y = 50 - (boundedCp / 700) * 40;
        return `${x},${y}`;
      })
      .join(' ');
  }, [analysisRows]);

  const topPreset = useMemo(() => BOARD_PRESETS.find((preset) => preset.id === boardPresetId) ?? BOARD_PRESETS[0], [boardPresetId]);

  const runAnalysis = useCallback(async () => {
    if (!game) {
      return;
    }

    setAnalyzing(true);
    setAnalysisProgress({ phase: 'preparing', completedMoves: 0, totalMoves: 0 });
    setAnalysisMessage('Starting local Stockfish analysis...');

    try {
      await analyzeGame(game.id, { movetimeMs: 250 }, (progress) => {
        setAnalysisProgress(progress);
      });

      const refreshed = await getAnalysisForGame(game.id);
      setAnalysisRows(refreshed);
      setAnalysisMessage(`Analysis complete: ${refreshed.length} moves evaluated.`);
    } catch (analysisError) {
      setAnalysisMessage(
        analysisError instanceof Error ? analysisError.message : 'Analysis failed unexpectedly.',
      );
    } finally {
      setAnalyzing(false);
    }
  }, [game]);

  useEffect(() => {
    if (!game || !replay || replayLoading || analyzing) {
      return;
    }

    if (analysisRows.length > 0) {
      return;
    }

    if (autoAnalysisGameIdRef.current === game.id) {
      return;
    }

    autoAnalysisGameIdRef.current = game.id;
    void runAnalysis();
  }, [analysisRows.length, analyzing, game, replay, replayLoading, runAnalysis]);

  const onGeneratePuzzles = async () => {
    if (!game) {
      return;
    }

    try {
      const count = await generatePuzzles(game.id);
      setPuzzleMessage(`Generated ${count} new puzzle${count === 1 ? '' : 's'}.`);
    } catch (generationError) {
      setPuzzleMessage(
        generationError instanceof Error ? generationError.message : 'Could not generate puzzles.',
      );
    }
  };

  const onCopyFen = async () => {
    try {
      await navigator.clipboard.writeText(currentFen);
      setAnalysisMessage('FEN copied to clipboard.');
    } catch {
      setAnalysisMessage('Clipboard unavailable.');
    }
  };

  const onCopyPgn = async () => {
    if (!game) {
      return;
    }

    try {
      await navigator.clipboard.writeText(game.pgn);
      setAnalysisMessage('PGN copied to clipboard.');
    } catch {
      setAnalysisMessage('Clipboard unavailable.');
    }
  };

  if (loadingGame || replayLoading) {
    return <ReplayLoadingShell />;
  }

  if (error || !game || !replay || !players || !topPlayer || !bottomPlayer) {
    return (
      <section className="page-shell">
        <div className="panel p-6">
          <p className="text-rose-600">{error ?? 'Invalid game data.'}</p>
          <Link className="mt-4 inline-flex text-sm font-medium text-[var(--accent)]" to="/games">
            Back to games
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto h-full w-full max-w-[1500px] p-3 md:p-4">
      <div className="grid h-full min-h-0 gap-4 xl:grid-cols-[minmax(0,1fr),360px]">
        <div className="flex min-h-0 flex-col rounded-2xl border border-[var(--review-border)] bg-[var(--review-bg)] text-[var(--review-ink)] shadow-[0_20px_70px_rgba(0,0,0,0.2)]">
          <div className="flex h-12 items-center justify-between border-b border-[var(--review-border)] px-4">
            <p className="truncate text-sm font-semibold">
              {topPlayer.name} <span className="text-[var(--review-muted)]">({topPlayer.rating})</span>
              {flagByColor[topPlayer.color] ? <span className="ml-2">{flagByColor[topPlayer.color]}</span> : null}
            </p>
            <p className="mono text-lg font-semibold tracking-wide text-[var(--review-muted)]">{topClock}</p>
          </div>

          <div className="min-h-0 flex-1 p-3 md:p-4">
            <div className="grid h-full min-h-0 min-w-0 gap-3 md:grid-cols-[auto,minmax(0,1fr)]">
              <EvalBar scoreCp={currentWhiteEvalCp} orientation={orientation} variant="review" />

              <div className="relative flex h-full min-h-0 min-w-0 items-center justify-center">
                <Board
                  fen={currentFen}
                  orientation={orientation}
                  lastMoveUci={lastMoveUci}
                  limitWidth={false}
                  className="h-full"
                  frameClassName="rounded-none border-0 bg-transparent"
                />

                {analyzing ? (
                  <div className="absolute inset-0 grid place-items-center rounded-lg bg-[var(--review-overlay)] backdrop-blur-[1px]">
                    <div className="w-full max-w-xs rounded-xl border border-[var(--review-border)] bg-[var(--review-panel)]/95 p-4 text-center text-[var(--review-ink)]">
                      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--review-border)] border-t-emerald-400" />
                      <p className="mt-3 text-sm font-semibold">Running Stockfish analysis</p>
                      <p className="mt-1 text-xs text-[var(--review-muted)]">{renderProgressLabel(analysisProgress)}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                          style={{ width: `${analysisPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex h-12 items-center justify-between border-t border-[var(--review-border)] px-4">
            <p className="truncate text-sm font-semibold">
              {bottomPlayer.name} <span className="text-[var(--review-muted)]">({bottomPlayer.rating})</span>
              {flagByColor[bottomPlayer.color] ? <span className="ml-2">{flagByColor[bottomPlayer.color]}</span> : null}
            </p>
            <p className="mono text-lg font-semibold tracking-wide text-[var(--review-muted)]">{bottomClock}</p>
          </div>
        </div>

        <aside className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-[var(--review-border)] bg-[var(--review-panel)] text-[var(--review-ink)] shadow-[0_20px_70px_rgba(0,0,0,0.25)]">
          <div className="grid grid-cols-3 border-b border-[var(--review-border)]">
            <button
              type="button"
              onClick={() => setReviewTab('report')}
              className={`h-12 text-sm font-semibold transition ${
                reviewTab === 'report'
                  ? 'border-b-2 border-[var(--text-primary)] text-[var(--text-primary)]'
                  : 'text-[var(--review-muted)] hover:text-[var(--review-ink)]'
              }`}
            >
              Report
            </button>
            <button
              type="button"
              onClick={() => setReviewTab('analysis')}
              className={`h-12 text-sm font-semibold transition ${
                reviewTab === 'analysis'
                  ? 'border-b-2 border-[var(--text-primary)] text-[var(--text-primary)]'
                  : 'text-[var(--review-muted)] hover:text-[var(--review-ink)]'
              }`}
            >
              Analysis
            </button>
            <button
              type="button"
              onClick={() => setReviewTab('settings')}
              className={`h-12 text-sm font-semibold transition ${
                reviewTab === 'settings'
                  ? 'border-b-2 border-[var(--text-primary)] text-[var(--text-primary)]'
                  : 'text-[var(--review-muted)] hover:text-[var(--review-ink)]'
              }`}
            >
              Settings
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden p-3">
            {(analyzing || analysisRows.length === 0) && (
              <div className="mb-3 rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                <p className="text-sm font-semibold">Stockfish is analysing your game</p>
                <p className="mt-1 text-xs text-[var(--review-muted)]">{renderProgressLabel(analysisProgress)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-[var(--text-primary)] transition-all duration-500"
                    style={{ width: `${Math.max(6, analysisPercent)}%` }}
                  />
                </div>
              </div>
            )}

            {reviewTab === 'report' ? (
              <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto overflow-x-hidden pr-1">
                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold">
                        {players.white.name} <span className="text-[var(--review-muted)]">({players.white.rating})</span>
                        {flagByColor.white ? <span className="ml-1.5">{flagByColor.white}</span> : null}
                      </p>
                      <p className="text-xs text-[var(--review-muted)]">White</p>
                      <p className="mt-3 text-3xl font-bold">{reportAccuracyByColor.white}</p>
                      <p className="text-xs uppercase tracking-[0.2em] text-[var(--review-muted)]">Accuracy</p>
                    </div>

                    <span className="mt-4 rounded-full border border-[var(--review-border)] bg-[var(--review-panel)] px-2 py-0.5 text-xs font-semibold text-[var(--review-muted)]">vs</span>

                    <div className="min-w-0 text-right">
                      <p className="truncate text-base font-semibold">
                        {players.black.name} <span className="text-[var(--review-muted)]">({players.black.rating})</span>
                        {flagByColor.black ? <span className="ml-1.5">{flagByColor.black}</span> : null}
                      </p>
                      <p className="text-xs text-[var(--review-muted)]">Black</p>
                      <p className="mt-3 text-3xl font-bold">{reportAccuracyByColor.black}</p>
                      <p className="text-xs uppercase tracking-[0.2em] text-[var(--review-muted)]">Accuracy</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-[0.2em] text-[var(--review-muted)]">Eval Trend</p>
                    <p className="text-xs text-[var(--review-muted)]">Last {Math.min(48, analysisRows.length)} moves</p>
                  </div>
                  <div className="mt-2 h-32 rounded-lg border border-[var(--review-border)] bg-[var(--review-panel)]">
                    {reportSparklinePoints ? (
                      <svg viewBox="0 0 100 100" className="h-full w-full">
                        <line x1="0" y1="50" x2="100" y2="50" stroke="var(--review-border)" strokeWidth="0.8" />
                        <polyline
                          points={reportSparklinePoints}
                          fill="none"
                          stroke="var(--review-ink)"
                          strokeWidth="1.3"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                    ) : (
                      <div className="grid h-full place-items-center text-sm text-[var(--review-muted)]">Run analysis to fill report data.</div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--review-muted)]">
                    <span className="text-center">White</span>
                    <span className="text-center">Type</span>
                    <span className="text-center">Black</span>
                  </div>

                  <div className="mt-2 space-y-1.5">
                    {qualityRows.map((row) => (
                      <div key={row.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
                        <span className={`text-center font-semibold ${row.tone}`}>{row.white}</span>
                        <span className="inline-flex items-center justify-center gap-1 text-center text-[var(--review-ink)]">
                          <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black/10 px-1 text-[11px] font-bold dark:bg-white/10 ${row.tone}`}>
                            {row.icon}
                          </span>
                          <span className="text-xs text-[var(--review-muted)]">{row.label}</span>
                        </span>
                        <span className={`text-center font-semibold ${row.tone}`}>{row.black}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <span className="text-center text-lg font-bold">{gameRatingByColor.white}</span>
                    <span className="text-xs uppercase tracking-[0.16em] text-[var(--review-muted)]">Game Rating</span>
                    <span className="text-center text-lg font-bold">{gameRatingByColor.black}</span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm">
                    {([
                      { label: 'Opening', key: 'opening' as const },
                      { label: 'Middlegame', key: 'middlegame' as const },
                      { label: 'Endgame', key: 'endgame' as const },
                    ]).map((phase) => {
                      const whiteBadge = toPhaseBadge(phaseAccuracyByColor.white[phase.key]);
                      const blackBadge = toPhaseBadge(phaseAccuracyByColor.black[phase.key]);

                      return (
                        <div key={phase.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                          <span className={`text-center font-semibold ${whiteBadge.tone}`}>{whiteBadge.label}</span>
                          <span className="text-center text-xs text-[var(--review-muted)]">{phase.label}</span>
                          <span className={`text-center font-semibold ${blackBadge.tone}`}>{blackBadge.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {reviewTab === 'analysis' ? (
              <div className="flex h-full min-h-0 flex-col gap-3">
                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <p className="mono text-4xl font-bold text-[var(--review-ink)]">
                      {currentWhiteEvalCp === null ? '--' : `${currentWhiteEvalCp > 0 ? '+' : ''}${(currentWhiteEvalCp / 100).toFixed(2)}`}
                    </p>
                    <div className="flex items-center gap-2 text-sm text-[var(--review-muted)]">
                      <CpuChipIcon className="h-4 w-4" />
                      <span>{analysisProgress?.currentDepth ? `Depth ${analysisProgress.currentDepth}` : 'Depth --'}</span>
                      <button type="button" onClick={() => setReviewTab('settings')} className="text-[var(--review-muted)] transition hover:text-[var(--review-ink)]">
                        <Cog6ToothIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-[var(--review-muted)]">{renderProgressLabel(analysisProgress)}</p>
                </div>

                <div className="min-h-0 flex-1">
                  <MoveList
                    moves={moveItems}
                    currentPly={currentPly}
                    onSelect={setCurrentPly}
                    variant="review"
                    className="h-full max-h-none border-[var(--review-border)] bg-[var(--review-bg)] text-[var(--review-ink)]"
                  />
                </div>

                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <div className="flex flex-wrap gap-2">
                    {notableMistakes.length === 0 ? (
                      <p className="text-sm text-[var(--review-muted)]">Run analysis to unlock mistake jumps.</p>
                    ) : (
                      notableMistakes.slice(0, 10).map((row) => (
                        <button
                          key={row.ply}
                          type="button"
                          onClick={() => setCurrentPly(row.ply)}
                          className="rounded-full border border-[var(--review-border)] bg-[var(--review-panel)] px-2 py-1 text-xs text-[var(--review-ink)] transition hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          {row.ply} · {toTitleCase(row.label)}
                        </button>
                      ))
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={runAnalysis}
                      disabled={analyzing}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text-primary)] px-3 py-2 text-sm font-semibold text-[var(--panel-bg)] transition hover:opacity-90 disabled:opacity-50"
                    >
                      <CpuChipIcon className="h-4 w-4" />
                      {analyzing ? 'Analyzing...' : 'Start Review'}
                    </button>
                    <button
                      type="button"
                      onClick={onGeneratePuzzles}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--review-border)] bg-[var(--review-panel)] px-3 py-2 text-sm font-semibold text-[var(--review-ink)] transition hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <SparklesIcon className="h-4 w-4" />
                      Puzzles
                    </button>
                    <Link to="/train" className="rounded-md border border-[var(--review-border)] bg-[var(--review-panel)] px-3 py-2 text-sm font-semibold text-[var(--review-ink)] transition hover:bg-black/5 dark:hover:bg-white/10">
                      Train
                    </Link>
                  </div>

                  {analysisMessage ? <p className="mt-2 text-xs text-[var(--review-muted)]">{analysisMessage}</p> : null}
                  {puzzleMessage ? <p className="mt-1 text-xs text-[var(--review-muted)]">{puzzleMessage}</p> : null}
                </div>
              </div>
            ) : null}

            {reviewTab === 'settings' ? (
              <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto overflow-x-hidden pr-1">
                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Board</p>
                    <p className="text-xs text-[var(--review-muted)]">Current: {topPreset.name}</p>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {BOARD_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setBoardPresetId(preset.id)}
                        className={`rounded-lg border p-2 text-center transition ${
                          boardPresetId === preset.id
                            ? 'border-[var(--text-primary)] bg-black/5 dark:bg-white/10'
                            : 'border-[var(--review-border)] bg-[var(--review-panel)] hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="block h-14 rounded-md"
                          style={{
                            backgroundImage: `linear-gradient(45deg, ${preset.light} 25%, ${preset.dark} 25%, ${preset.dark} 50%, ${preset.light} 50%, ${preset.light} 75%, ${preset.dark} 75%, ${preset.dark} 100%)`,
                            backgroundSize: '26px 26px',
                          }}
                        />
                        <span className="mt-2 block text-[11px] font-medium">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--review-border)] bg-[var(--review-bg)] p-3">
                  <p className="text-sm font-semibold">Pieces</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {PIECE_PRESETS.map((preset) => {
                      const presetId = preset.toLowerCase().replace(/\s+/g, '-');

                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setPiecePresetId(presetId)}
                          className={`rounded-lg border px-3 py-2 text-left text-sm font-medium transition ${
                            piecePresetId === presetId
                              ? 'border-[var(--text-primary)] bg-black/5 dark:bg-white/10 text-[var(--text-primary)]'
                              : 'border-[var(--review-border)] bg-[var(--review-panel)] text-[var(--review-ink)] hover:bg-black/5 dark:hover:bg-white/10'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="px-1 text-xs text-[var(--review-muted)]">Settings are stored locally and applied to this device only.</p>
              </div>
            ) : null}
          </div>

          <div className="border-t border-[var(--review-border)] p-3">
            <div className="flex items-center justify-between text-xs text-[var(--review-muted)]">
              <span>{currentPly}/{replay.moves.length}</span>
              <span>{new Date(game.playedAt).toLocaleDateString()} · {game.timeControl}</span>
            </div>

            <input
              type="range"
              min={0}
              max={replay.moves.length}
              value={currentPly}
              onChange={(event) => setCurrentPly(Number(event.target.value))}
              className="mt-2 w-full"
              style={{ accentColor: 'var(--text-primary)' }}
            />

            <div className="mt-3 grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2">
              <button
                type="button"
                onClick={() => setCurrentPly(0)}
                className="grid h-11 place-items-center rounded-lg bg-[var(--text-primary)] text-[var(--panel-bg)] transition hover:opacity-90 disabled:opacity-50"
                disabled={currentPly === 0}
              >
                <ChevronDoubleLeftIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly((value) => Math.max(0, value - 1))}
                className="grid h-11 place-items-center rounded-lg bg-[var(--text-primary)] text-[var(--panel-bg)] transition hover:opacity-90 disabled:opacity-50"
                disabled={currentPly === 0}
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly((value) => Math.min(replay.moves.length, value + 1))}
                className="grid h-11 place-items-center rounded-lg bg-[var(--text-primary)] text-[var(--panel-bg)] transition hover:opacity-90 disabled:opacity-50"
                disabled={currentPly >= replay.moves.length}
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly(replay.moves.length)}
                className="grid h-11 place-items-center rounded-lg bg-[var(--text-primary)] text-[var(--panel-bg)] transition hover:opacity-90 disabled:opacity-50"
                disabled={currentPly >= replay.moves.length}
              >
                <ChevronDoubleRightIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setReviewTab('settings')}
                className="grid h-11 place-items-center rounded-lg border border-[var(--review-border)] bg-[var(--review-bg)] text-[var(--review-ink)] transition hover:bg-black/5 dark:hover:bg-white/10"
              >
                <EllipsisVerticalIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--review-border)] bg-[var(--review-bg)] px-2 py-1.5 text-xs text-[var(--review-ink)] transition hover:bg-black/5 dark:hover:bg-white/10"
              >
                <ArrowsRightLeftIcon className="h-3.5 w-3.5" />
                Flip
              </button>
              <button
                type="button"
                onClick={onCopyFen}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--review-border)] bg-[var(--review-bg)] px-2 py-1.5 text-xs text-[var(--review-ink)] transition hover:bg-black/5 dark:hover:bg-white/10"
              >
                <ClipboardDocumentIcon className="h-3.5 w-3.5" />
                FEN
              </button>
              <button
                type="button"
                onClick={onCopyPgn}
                className="rounded-md border border-[var(--review-border)] bg-[var(--review-bg)] px-2 py-1.5 text-xs text-[var(--review-ink)] transition hover:bg-black/5 dark:hover:bg-white/10"
              >
                PGN
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
