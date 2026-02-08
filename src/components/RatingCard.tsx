import type { TimeControlCategory } from '@/types';

interface RatingCardProps {
  timeControl: TimeControlCategory;
  rating: number | null;
  gameCount: number;
  isSelected: boolean;
  onClick: () => void;
}

const timeControlColors: Record<TimeControlCategory, string> = {
  bullet: 'bg-orange-500',
  blitz: 'bg-yellow-500',
  rapid: 'bg-green-500',
  daily: 'bg-blue-500',
  unknown: 'bg-gray-500',
};

const timeControlLabels: Record<TimeControlCategory, string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapid',
  daily: 'Daily',
  unknown: 'Unknown',
};

export function RatingCard({
  timeControl,
  rating,
  gameCount,
  isSelected,
  onClick,
}: RatingCardProps) {
  return (
    <button
      onClick={onClick}
      className={`relative overflow-hidden rounded-xl border-2 p-6 text-left transition-all ${
        isSelected
          ? 'border-[var(--text-primary)] bg-[var(--panel-bg)] shadow-lg'
          : 'border-[var(--panel-border)] bg-[var(--panel-bg)] hover:border-[var(--text-muted)]'
      }`}
    >
      <div className={`absolute left-0 top-0 h-full w-1 ${timeControlColors[timeControl]}`} />
      <div className="pl-3">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
          {timeControlLabels[timeControl]}
        </p>
        <p className="mt-1 text-3xl font-bold text-[var(--text-primary)]">{rating ?? '—'}</p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">{gameCount} games played</p>
      </div>
    </button>
  );
}
