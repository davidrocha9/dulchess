interface EvalBarProps {
  scoreCp: number | null;
  orientation?: 'white' | 'black';
  variant?: 'default' | 'review';
  className?: string;
}

function formatEvalLabel(scoreCp: number | null): string {
  if (scoreCp === null) {
    return '--';
  }

  const pawns = scoreCp / 100;

  if (Math.abs(pawns) < 0.005) {
    return '0.00';
  }

  const sign = pawns > 0 ? '+' : '';
  return `${sign}${pawns.toFixed(2)}`;
}

export function EvalBar({ scoreCp, orientation = 'white', variant = 'default', className }: EvalBarProps) {
  const bounded = Math.max(-1200, Math.min(1200, scoreCp ?? 0));
  const whitePct = Math.round(((bounded + 1200) / 2400) * 100);
  const valueLabel = formatEvalLabel(scoreCp);
  const topColor = orientation === 'white' ? 'black' : 'white';
  const bottomColor = orientation;

  const topPct = topColor === 'white' ? whitePct : 100 - whitePct;
  const bottomPct = 100 - topPct;

  const topEvalCp = scoreCp === null ? null : topColor === 'white' ? scoreCp : -scoreCp;
  const bottomEvalCp = scoreCp === null ? null : bottomColor === 'white' ? scoreCp : -scoreCp;

  const topLabel = formatEvalLabel(topEvalCp);
  const bottomLabel = formatEvalLabel(bottomEvalCp);

  if (variant === 'review') {
    const trackStyle = {
      background: topColor === 'white' ? '#f3f4f6' : '#0f1117',
    };
    const fillStyle = {
      height: `${bottomPct}%`,
      background: bottomColor === 'white' ? '#ffffff' : '#1f2937',
    };

    return (
      <div className={`flex h-full min-h-0 w-10 flex-col items-center gap-1 ${className ?? ''}`.trim()}>
        <span className="mono text-[10px] text-[var(--review-muted)]">{topLabel}</span>
        <div
          className="relative min-h-0 w-3 flex-1 overflow-hidden rounded-full border border-[var(--review-border)]"
          style={trackStyle}
        >
          <div className="absolute inset-x-0 bottom-0 transition-all duration-500" style={fillStyle} />
        </div>
        <span className="mono text-[10px] text-[var(--review-muted)]">{bottomLabel}</span>
      </div>
    );
  }

  return (
    <div className={`panel flex items-center gap-4 p-3 ${className ?? ''}`.trim()}>
      <div className="relative h-44 w-7 overflow-hidden rounded-full border border-slate-300/70 bg-slate-900 dark:border-slate-600/70">
        <div className="absolute inset-x-0 bottom-0 bg-slate-50" style={{ height: `${whitePct}%` }} />
      </div>
      <div className="text-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Eval</p>
        <p className="mono mt-1 text-lg font-medium">{valueLabel}</p>
      </div>
    </div>
  );
}
