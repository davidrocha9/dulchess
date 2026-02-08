import { useState } from 'react';

import { useHomeDashboardContext } from '@/features/home/HomeDashboardContext';
import { CHART_RANGES, formatDateLabel } from '@/features/home/shared';

function getTickIndices(length: number, maxTicks = 6): number[] {
  if (length <= 1) {
    return [0];
  }

  const tickCount = Math.min(maxTicks, length);
  const indices = new Set<number>();

  for (let i = 0; i < tickCount; i += 1) {
    const value = Math.round((i * (length - 1)) / (tickCount - 1));
    indices.add(value);
  }

  return [...indices].sort((a, b) => a - b);
}

function ChartSkeleton() {
  return (
    <div className="mt-2 overflow-x-auto rounded-md border border-[var(--panel-border)] p-3">
      <div className="aspect-[900/280] min-w-[680px] animate-pulse rounded bg-slate-500/10" />
    </div>
  );
}

export function RatingEvolutionChart() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { rangedHistory, loadingData, selectedRange, setSelectedRange } = useHomeDashboardContext();

  const history = rangedHistory;

  return (
    <>
      <div className="mb-3 mt-4 flex flex-wrap items-center justify-end gap-2 text-sm text-[var(--text-muted)]">
        <span className="text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">Period</span>
        {CHART_RANGES.map((range) => (
          <button
            key={range.value}
            type="button"
            onClick={() => setSelectedRange(range.value)}
            className={`rounded-md border px-2.5 py-1 text-xs transition ${
              selectedRange === range.value
                ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--app-bg)]'
                : 'border-[var(--panel-border)] bg-[var(--panel-bg)] text-[var(--text-muted)]'
            }`}
          >
            {range.label}
          </button>
        ))}
      </div>

      {loadingData ? <ChartSkeleton /> : null}

      {!loadingData && history.data.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--text-muted)]">No rating data found for this period.</p>
      ) : null}

      {!loadingData && history.data.length > 0 ? (
        <div className="mt-2">
          <div className="overflow-x-auto rounded-md border border-[var(--panel-border)] p-3">
            <svg
              viewBox="0 0 900 280"
              className="min-w-[680px]"
              role="img"
              aria-label="Rating evolution chart"
            >
              {(() => {
                const width = 900;
                const height = 280;
                const paddingX = 62;
                const paddingY = 26;
                const innerWidth = width - paddingX * 2;
                const innerHeight = height - paddingY * 2;

                const sorted = [...history.data].sort(
                  (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
                );

                const values = sorted.map((point) => point.rating);
                const min = Math.min(...values);
                const max = Math.max(...values);
                const range = Math.max(1, max - min);

                const points = sorted
                  .map((point, idx) => {
                    const x =
                      sorted.length === 1
                        ? paddingX + innerWidth / 2
                        : paddingX + (idx / (sorted.length - 1)) * innerWidth;
                    const y = paddingY + (1 - (point.rating - min) / range) * innerHeight;
                    return `${x},${y}`;
                  })
                  .join(' ');

                const ticks = getTickIndices(sorted.length, 6);
                const yTicks = 5;
                const yTickValues = Array.from({ length: yTicks }, (_, idx) =>
                  Math.round(max - (idx / (yTicks - 1)) * range),
                );

                return (
                  <>
                    {yTickValues.map((tickValue, idx) => {
                      const y = paddingY + (idx / (yTicks - 1)) * innerHeight;
                      return (
                        <g key={tickValue}>
                          <line
                            x1={paddingX}
                            y1={y}
                            x2={width - paddingX}
                            y2={y}
                            stroke="currentColor"
                            strokeOpacity="0.12"
                          />
                          <text
                            x={paddingX - 8}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-[var(--text-muted)] text-[10px]"
                          >
                            {tickValue}
                          </text>
                        </g>
                      );
                    })}

                    <polyline
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      points={points}
                      className="text-[var(--text-primary)]"
                    />

                    {sorted.map((point, idx) => {
                      const x =
                        sorted.length === 1
                          ? paddingX + innerWidth / 2
                          : paddingX + (idx / (sorted.length - 1)) * innerWidth;
                      const y = paddingY + (1 - (point.rating - min) / range) * innerHeight;
                      const isHovered = hoveredIndex === idx;
                      const tooltipX = Math.max(8, Math.min(width - 140, x - 70));
                      const tooltipY = Math.max(8, y - 54);

                      return (
                        <g key={`${point.date}-${idx}`}>
                          <circle
                            cx={x}
                            cy={y}
                            r={8}
                            className="cursor-pointer fill-transparent"
                            onMouseEnter={() => setHoveredIndex(idx)}
                            onMouseLeave={() => setHoveredIndex(null)}
                          />

                          {isHovered ? (
                            <>
                              <circle cx={x} cy={y} r={4} className="fill-[var(--text-primary)]" />
                              <line
                                x1={x}
                                y1={paddingY}
                                x2={x}
                                y2={height - paddingY}
                                stroke="currentColor"
                                strokeOpacity="0.2"
                              />
                              <rect
                                x={tooltipX}
                                y={tooltipY}
                                width={140}
                                height={42}
                                rx={8}
                                className="fill-[var(--panel-bg)]"
                                stroke="currentColor"
                                strokeOpacity="0.22"
                              />
                              <text
                                x={tooltipX + 10}
                                y={tooltipY + 16}
                                className="fill-[var(--text-muted)] text-[10px]"
                              >
                                {formatDateLabel(point.date)}
                              </text>
                              <text
                                x={tooltipX + 10}
                                y={tooltipY + 31}
                                className="fill-[var(--text-primary)] text-[11px] font-semibold"
                              >
                                Rating: {point.rating}
                              </text>
                            </>
                          ) : null}
                        </g>
                      );
                    })}

                    {ticks.map((index) => {
                      const x =
                        sorted.length === 1
                          ? paddingX + innerWidth / 2
                          : paddingX + (index / (sorted.length - 1)) * innerWidth;

                      return (
                        <text
                          key={index}
                          x={x}
                          y={height - 6}
                          textAnchor="middle"
                          className="fill-[var(--text-muted)] text-[10px]"
                        >
                          {formatDateLabel(sorted[index].date)}
                        </text>
                      );
                    })}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>
      ) : null}
    </>
  );
}
