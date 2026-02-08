import { type FormEvent, useEffect, useMemo, useState } from 'react';

import { Board } from '@/components/Board';
import {
  getPuzzleById,
  getPuzzleStats,
  startTrainingSession,
  submitPuzzleMove,
} from '@/store/repositories';
import type { Puzzle, PuzzleAttemptResult, TrainingSession } from '@/types';

export function TrainPage() {
  const [size, setSize] = useState(5);
  const [session, setSession] = useState<TrainingSession | null>(null);
  const [currentPuzzle, setCurrentPuzzle] = useState<Puzzle | null>(null);
  const [moveInput, setMoveInput] = useState('');
  const [feedback, setFeedback] = useState<PuzzleAttemptResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({ attempts: 0, correct: 0, accuracy: 0 });

  useEffect(() => {
    void refreshStats();
  }, []);

  const refreshStats = async () => {
    const result = await getPuzzleStats();
    setStats(result);
  };

  const beginSession = async () => {
    setError(null);
    setFeedback(null);

    try {
      const nextSession = await startTrainingSession(size);
      setSession(nextSession);

      const firstPuzzle = await getPuzzleById(nextSession.puzzleIds[0]);

      if (!firstPuzzle) {
        throw new Error('Unable to load first puzzle.');
      }

      setCurrentPuzzle(firstPuzzle);
      setMoveInput('');
    } catch (sessionError) {
      setError(sessionError instanceof Error ? sessionError.message : 'Could not start session.');
    }
  };

  const onSubmitMove = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!session || !currentPuzzle) {
      return;
    }

    setError(null);

    try {
      const result = await submitPuzzleMove(session.id, currentPuzzle.id, moveInput);
      setFeedback(result);
      setMoveInput('');

      if (!result.completed && result.nextPuzzleId) {
        const nextPuzzle = await getPuzzleById(result.nextPuzzleId);
        if (nextPuzzle) {
          setCurrentPuzzle(nextPuzzle);
        }
      }

      setSession((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          currentIndex: Math.min(prev.currentIndex + 1, prev.size),
          attempts: prev.attempts + 1,
          correct: prev.correct + (result.correct ? 1 : 0),
        };
      });

      await refreshStats();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not submit move.');
    }
  };

  const sessionProgress = useMemo(() => {
    if (!session) {
      return 'No session active';
    }

    return `${Math.min(session.currentIndex + 1, session.size)}/${session.size}`;
  }, [session]);

  return (
    <section className="page-shell md:grid-cols-[minmax(0,1fr),minmax(0,1fr)]">
      <div className="motion-fade-up grid gap-4">
        <div className="panel p-5">
          {currentPuzzle ? (
            <Board fen={currentPuzzle.fen} orientation={currentPuzzle.sideToMove} />
          ) : (
            <div className="panel-soft flex aspect-square w-full max-w-[520px] items-center justify-center text-sm text-[var(--text-muted)]">
              No puzzle selected
            </div>
          )}
        </div>

        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Performance</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{(stats.accuracy * 100).toFixed(1)}%</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {stats.correct} correct / {stats.attempts} attempts
          </p>
        </div>
      </div>

      <div className="motion-fade-up grid gap-4">
        <header className="panel p-5">
          <h1 className="page-title">Training Arena</h1>
          <p className="page-subtitle mt-2">
            Find the best move for <span className="font-semibold">{currentPuzzle?.sideToMove ?? '...'}</span>.
          </p>
          <p className="mt-3 text-sm text-[var(--text-muted)]">Session progress: {sessionProgress}</p>
        </header>

        <div className="panel grid gap-3 p-5">
          <label className="field-label max-w-[180px]">
            <span>Session size</span>
            <input
              type="number"
              min={1}
              max={20}
              value={size}
              onChange={(event) => setSize(Number(event.target.value) || 5)}
              className="field-control"
            />
          </label>
          <button type="button" onClick={beginSession} className="btn-primary w-fit">
            Start Session
          </button>
        </div>

        <form onSubmit={onSubmitMove} className="panel grid gap-3 p-5">
          <label className="field-label">
            <span>Enter move in UCI format (e.g. e2e4, e7e8q)</span>
            <input
              required
              value={moveInput}
              onChange={(event) => setMoveInput(event.target.value)}
              className="field-control mono"
            />
          </label>

          <button type="submit" disabled={!session || !currentPuzzle} className="btn-secondary w-fit">
            Submit Move
          </button>
        </form>

        {feedback ? (
          <div className="panel p-5 text-sm">
            <p className={feedback.correct ? 'font-semibold text-emerald-500' : 'font-semibold text-rose-500'}>
              {feedback.correct ? 'Correct' : 'Incorrect'}
            </p>
            <p className="mt-2">
              Best move: <span className="mono">{feedback.bestMoveUci}</span>
            </p>
            <p className="mt-1 text-[var(--text-muted)]">PV: {feedback.pvUci.join(' ') || 'N/A'}</p>
            <p className="mt-1 text-[var(--text-muted)]">
              Session accuracy: {(feedback.accuracy * 100).toFixed(1)}%
            </p>
          </div>
        ) : null}

        {error ? <p className="px-1 text-sm text-rose-600">{error}</p> : null}
      </div>
    </section>
  );
}
