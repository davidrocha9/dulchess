import type { MoveLabel } from '@/types';

export interface MoveListItem {
  ply: number;
  san: string;
  label?: MoveLabel;
}

interface MoveListProps {
  moves: MoveListItem[];
  currentPly: number;
  onSelect: (ply: number) => void;
  variant?: 'default' | 'review';
  className?: string;
}

const LABEL_COLORS: Record<MoveLabel, string> = {
  ok: 'bg-slate-300/70 dark:bg-slate-600/60',
  inaccuracy: 'bg-amber-400',
  mistake: 'bg-orange-500',
  blunder: 'bg-rose-500',
};

export function MoveList({
  moves,
  currentPly,
  onSelect,
  variant = 'default',
  className,
}: MoveListProps) {
  const listClassName =
    variant === 'review'
      ? 'max-h-[420px] overflow-auto rounded-xl border border-[var(--review-border)] bg-[var(--review-panel)] p-3 text-sm text-[var(--review-ink)]'
      : 'panel max-h-[480px] overflow-auto p-3 text-sm';

  const activeClassName =
    variant === 'review'
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
      : 'bg-cyan-500/15 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-200';

  const idleClassName = variant === 'review' ? 'hover:bg-slate-500/10' : 'hover:bg-slate-500/10';

  return (
    <ol className={`${listClassName} ${className ?? ''}`.trim()}>
      {moves.map((move) => (
        <li key={move.ply} className="mb-1 last:mb-0">
          <button
            type="button"
            onClick={() => onSelect(move.ply)}
            className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition ${
              currentPly === move.ply
                ? activeClassName
                : idleClassName
            }`}
          >
            <span className="mono text-[0.82rem]">
              {move.ply}. {move.san}
            </span>
            {move.label ? (
              <span
                title={move.label}
                className={`inline-block h-2.5 w-2.5 rounded-full ${LABEL_COLORS[move.label]}`}
              />
            ) : null}
          </button>
        </li>
      ))}
    </ol>
  );
}
