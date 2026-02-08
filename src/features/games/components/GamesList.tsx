import { Link } from 'react-router-dom';

import {
  CONTROL_ICON,
  MATCH_HEADER_GRID_CLASS,
  MATCH_ROW_GRID_CLASS,
  RESULT_CARD_STYLE,
  formatRatingChange,
  getPlayerRating,
  isGameUnrated,
  parsePlayerRows,
  parseResultScore,
  parseTimeControlLabel,
} from '@/features/home/shared';
import type { GameListItem } from '@/types';

interface GamesListProps {
  games: GameListItem[];
  loading: boolean;
}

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

function GamesListSkeleton() {
  return (
    <div className="mt-1">
      <HeaderRow />
      <ul className="grid gap-2" aria-hidden>
        {Array.from({ length: 25 }).map((_, index) => (
          <li
            key={index}
            className="animate-pulse rounded-md border border-[var(--panel-border)] bg-slate-500/5 py-1"
          >
            <div className={`${MATCH_ROW_GRID_CLASS} px-2 py-1.5`}>
              <div className="col-span-1 flex items-center justify-center">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="h-6 w-6 rounded-md bg-slate-500/20" />
                  <div className="h-2.5 w-8 rounded bg-slate-500/20" />
                </div>
              </div>
              <div className="col-span-6 grid gap-2">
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
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GamesList({ games, loading }: GamesListProps) {
  if (loading) {
    return <GamesListSkeleton />;
  }

  if (games.length === 0) {
    return (
      <div className="panel-soft p-8 text-sm text-[var(--text-muted)]">
        No matches found!
      </div>
    );
  }

  return (
    <div className="mt-1">
      <HeaderRow />

      <ul className="grid gap-2">
        {games.map((game, index) => {
          const players = parsePlayerRows(game, game.username);
          const score = parseResultScore(game);
          const timeLabel = parseTimeControlLabel(game.pgn, game.timeControl);
          const previousGame = index < games.length - 1 ? games[index + 1] : null;
          const ratingDelta = formatRatingChange(
            previousGame ? getPlayerRating(previousGame) : null,
            getPlayerRating(game),
          );

          return (
            <li key={game.id} className="motion-fade-up" style={{ animationDelay: `${index * 20}ms` }}>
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
                      {isGameUnrated(game) ? (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-1 py-0 text-[9px] font-medium text-amber-700 dark:text-amber-300">
                          Unrated
                        </span>
                      ) : null}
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
                      className={`text-sm font-semibold ${ratingDelta.startsWith('+')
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
                    {game.moveCount}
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
  );
}
