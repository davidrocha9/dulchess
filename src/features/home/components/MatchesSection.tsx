import { Link } from 'react-router-dom';

import { useHomeDashboardContext } from '@/features/home/HomeDashboardContext';
import {
  CONTROL_ICON,
  CONTROL_LABEL,
  formatRatingChange,
  getMoveCountFromPgn,
  getPlayerRating,
  isGameUnrated,
  MATCH_HEADER_GRID_CLASS,
  MATCH_ROW_GRID_CLASS,
  parsePlayerRows,
  parseResultScore,
  parseTimeControlLabel,
  RESULT_CARD_STYLE,
} from '@/features/home/shared';

function HeaderRow() {
  return (
    <div className={MATCH_HEADER_GRID_CLASS}>
      <span className="col-span-1 text-center">Mode</span>
      <span className="col-span-6">Players</span>
      <span className="col-span-1 text-center">Result</span>
      <span className="col-span-1 text-center">Change</span>
      <span className="col-span-1 text-center">Moves</span>
      <span className="col-span-2 text-right">Date</span>
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="grid gap-2">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-md border border-[var(--panel-border)] bg-slate-500/5 py-1"
        >
          <div className={`${MATCH_ROW_GRID_CLASS} px-2 py-1`}>
            <div className="col-span-1 flex items-center justify-center">
              <div className="flex flex-col items-center gap-0.5">
                <div className="h-6 w-6 rounded-md bg-slate-500/20" />
                <div className="h-2.5 w-8 rounded bg-slate-500/20" />
              </div>
            </div>
            <div className="col-span-6 grid gap-1.5">
              <div className="h-3.5 w-32 rounded bg-slate-500/20" />
              <div className="h-3.5 w-32 rounded bg-slate-500/20" />
            </div>
            <div className="col-span-1 flex items-center justify-center">
              <div className="h-3.5 w-7 rounded bg-slate-500/20" />
            </div>
            <div className="col-span-1 flex items-center justify-center">
              <div className="h-3.5 w-10 rounded bg-slate-500/20" />
            </div>
            <div className="col-span-1 flex items-center justify-center">
              <div className="h-3.5 w-8 rounded bg-slate-500/20" />
            </div>
            <div className="col-span-2 flex items-center justify-end">
              <div className="h-3.5 w-16 rounded bg-slate-500/20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MatchesSection() {
  const {
    loadingData,
    activeUser,
    selectedControl,
    recentMatches,
    recentMatchesWindow,
  } = useHomeDashboardContext();

  if (!activeUser) {
    return null;
  }

  return (
    <div className="mt-6 border-t border-[var(--panel-border)] pt-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold">Last 10 matches</h3>
        <span className="text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
          {CONTROL_LABEL[selectedControl]}
        </span>
      </div>

      {loadingData ? (
        <div className="mt-3">
          <HeaderRow />
          <SkeletonRows />
        </div>
      ) : null}

      {!loadingData && recentMatches.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          No recent matches for this time control in the selected period.
        </p>
      ) : null}

      {!loadingData && recentMatches.length > 0 ? (
        <div className="mt-3">
          <HeaderRow />

          <ul className="grid gap-2">
            {recentMatches.map((game, index) => {
              const players = parsePlayerRows(game, activeUser);
              const score = parseResultScore(game);
              const timeLabel = parseTimeControlLabel(game.pgn, game.timeControl);
              const previousGame =
                index < recentMatchesWindow.length - 1 ? recentMatchesWindow[index + 1] : null;
              const ratingDelta = formatRatingChange(
                previousGame ? getPlayerRating(previousGame) : null,
                getPlayerRating(game),
              );

              return (
                <li key={game.id}>
                  <Link
                    to={`/game/${game.id}`}
                    className={`block rounded-md border px-2 py-1 transition ${RESULT_CARD_STYLE[game.result]}`}
                  >
                    <div className={MATCH_ROW_GRID_CLASS}>
                      <div className="col-span-1 flex items-center justify-center">
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="grid h-6 w-6 place-items-center rounded-md border border-[var(--panel-border)] bg-[var(--panel-bg)] text-[var(--text-muted)]">
                            {CONTROL_ICON[game.timeControl]}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)]">{timeLabel}</span>
                          {isGameUnrated(game) && (
                            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-1 py-0 text-[9px] font-medium text-amber-700 dark:text-amber-300">
                              Unrated
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="col-span-6 grid gap-0.5">
                        <p className="flex items-center gap-2 truncate">
                          <span className="h-2.5 w-2.5 rounded-[2px] border border-slate-400 bg-white" />
                          <span className="font-medium">{players.white.name}</span>{' '}
                          <span className="text-[var(--text-muted)]">({players.white.rating})</span>
                        </p>
                        <p className="flex items-center gap-2 truncate">
                          <span className="h-2.5 w-2.5 rounded-[2px] border border-slate-500 bg-slate-900 dark:border-white/70" />
                          <span className="font-medium">{players.black.name}</span>{' '}
                          <span className="text-[var(--text-muted)]">({players.black.rating})</span>
                        </p>
                      </div>

                      <div className="col-span-1 grid items-center justify-center gap-1 text-sm font-semibold">
                        <span className="text-center">{score.white}</span>
                        <span className="text-center">{score.black}</span>
                      </div>

                      <div className="col-span-1 flex items-center justify-center">
                        <span
                          className={`text-sm font-semibold ${
                            ratingDelta.startsWith('+')
                              ? 'text-emerald-600 dark:text-emerald-300'
                              : ratingDelta.startsWith('-')
                                ? 'text-rose-600 dark:text-rose-300'
                                : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {ratingDelta}
                        </span>
                      </div>

                      <div className="col-span-1 flex items-center justify-center text-[var(--text-muted)]">
                        {getMoveCountFromPgn(game.pgn)}
                      </div>

                      <div className="col-span-2 flex items-center justify-end text-xs text-[var(--text-muted)]">
                        {new Date(game.playedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
