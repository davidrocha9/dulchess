import { Chess } from 'chess.js';

import { classifyMoveDelta } from '@/lib/analysis/classify';
import { engineClient } from '@/lib/analysis/engineClient';
import { db } from '@/store/db';
import type { AnalysisOptions, MoveAnalysis, PlayerColor } from '@/types';

interface ReplayMove {
  ply: number;
  fenBefore: string;
  uci: string;
  turn: PlayerColor;
}

export interface AnalyzeGameProgress {
  phase: 'preparing' | 'analyzing' | 'saving' | 'complete';
  completedMoves: number;
  totalMoves: number;
  currentPly?: number;
  currentDepth?: number;
}

export async function analyzeGame(
  gameId: string,
  options: AnalysisOptions,
  onProgress?: (progress: AnalyzeGameProgress) => void,
): Promise<void> {
  const game = await db.games.get(gameId);

  if (!game) {
    throw new Error('Game not found.');
  }

  await engineClient.init();

  const replayMoves = buildReplayMoves(game.pgn);
  const targetMoves = replayMoves;
  const totalMoves = targetMoves.length;

  const analysisRows: MoveAnalysis[] = [];

  onProgress?.({ phase: 'preparing', completedMoves: 0, totalMoves });

  let activePly: number | undefined;

  try {
    engineClient.setProgressHandler((event) => {
      if (activePly === undefined) {
        return;
      }

      onProgress?.({
        phase: 'analyzing',
        completedMoves: analysisRows.length,
        totalMoves,
        currentPly: activePly,
        currentDepth: event.depth,
      });
    });

    for (let index = 0; index < targetMoves.length; index += 1) {
      const move = targetMoves[index];
      activePly = move.ply;

      const best = await engineClient.analyzePosition(move.fenBefore, options.movetimeMs);

      const afterPlayed = new Chess(move.fenBefore);
      const applied = afterPlayed.move({
        from: move.uci.slice(0, 2),
        to: move.uci.slice(2, 4),
        promotion: move.uci[4] as 'q' | 'r' | 'b' | 'n' | undefined,
      });

      if (!applied) {
        continue;
      }

      const playedEvalFromOpp = await engineClient.analyzePosition(afterPlayed.fen(), options.movetimeMs);

      const playedEvalCp = -playedEvalFromOpp.scoreCp;
      const bestEvalCp = best.scoreCp;
      const deltaCp = Math.max(0, bestEvalCp - playedEvalCp);

      analysisRows.push({
        gameId,
        ply: move.ply,
        fenBefore: move.fenBefore,
        playedMoveUci: move.uci,
        bestMoveUci: best.bestMoveUci,
        playedEvalCp,
        bestEvalCp,
        deltaCp,
        label: classifyMoveDelta(deltaCp),
        pvUci: best.pvUci,
      });

      onProgress?.({
        phase: 'analyzing',
        completedMoves: index + 1,
        totalMoves,
        currentPly: move.ply,
      });
    }
  } finally {
    engineClient.setProgressHandler(null);
  }

  onProgress?.({ phase: 'saving', completedMoves: analysisRows.length, totalMoves });

  await db.transaction('rw', db.analysis, async () => {
    await db.analysis.where('gameId').equals(gameId).delete();

    for (const row of analysisRows) {
      await db.analysis.put(row);
    }
  });

  onProgress?.({ phase: 'complete', completedMoves: analysisRows.length, totalMoves });
}

export async function getAnalysisForGame(gameId: string): Promise<MoveAnalysis[]> {
  return db.analysis.where('gameId').equals(gameId).sortBy('ply');
}

function buildReplayMoves(pgn: string): ReplayMove[] {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const headers = chess.header();

  const verbose = chess.history({ verbose: true });

  const replay = headers.FEN ? new Chess(headers.FEN) : new Chess();

  return verbose.map((move, idx) => {
    const fenBefore = replay.fen();

    const moveUci = `${move.from}${move.to}${move.promotion ?? ''}`;

    replay.move(move);

    return {
      ply: idx + 1,
      fenBefore,
      uci: moveUci,
      turn: move.color === 'w' ? 'white' : 'black',
    };
  });
}
