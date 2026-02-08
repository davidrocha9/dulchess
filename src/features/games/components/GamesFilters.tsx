import type { PlayerColor, TimeControlCategory } from '@/types';

interface GamesFiltersProps {
  summary: string;
  username?: string;
  playerColor: PlayerColor | 'all';
  timeControl: TimeControlCategory | 'all';
  onChange: (key: string, value: string) => void;
}

export function GamesFilters({ summary, username, playerColor, timeControl, onChange }: GamesFiltersProps) {
  return (
    <header className="panel motion-fade-up grid gap-4 p-5 md:grid-cols-4 md:items-end">
      <label className="field-label">
        <span>Color</span>
        <select
          value={playerColor}
          onChange={(event) => onChange('color', event.target.value)}
          className="field-control"
        >
          <option value="all">All</option>
          <option value="white">White</option>
          <option value="black">Black</option>
        </select>
      </label>

      <label className="field-label">
        <span>Time control</span>
        <select
          value={timeControl}
          onChange={(event) => onChange('timeControl', event.target.value)}
          className="field-control"
        >
          <option value="all">All</option>
          <option value="bullet">Bullet</option>
          <option value="blitz">Blitz</option>
          <option value="rapid">Rapid</option>
          <option value="daily">Daily</option>
          <option value="unknown">Unknown</option>
        </select>
      </label>

      <label className="field-label">
        <span>Player</span>
        <input
          value={username ?? ''}
          onChange={(event) => onChange('username', event.target.value)}
          placeholder="Filter by username"
          className="field-control"
        />
      </label>

      <div className="field-label">
        <span>Games</span>
        <div className="field-control flex items-center justify-between">
          <span className="text-sm text-[var(--text-muted)]">Total</span>
          <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">{summary}</span>
        </div>
      </div>
    </header>
  );
}
