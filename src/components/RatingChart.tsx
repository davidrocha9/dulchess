import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

import type { TimeControlCategory } from '@/types';

interface RatingPoint {
  date: string;
  rating: number;
}

interface RatingChartProps {
  timeControl: TimeControlCategory;
  data: RatingPoint[];
}

const timeControlColors: Record<TimeControlCategory, string> = {
  bullet: '#f97316',
  blitz: '#eab308',
  rapid: '#22c55e',
  daily: '#3b82f6',
  unknown: '#6b7280',
};

const timeControlLabels: Record<TimeControlCategory, string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapid',
  daily: 'Daily',
  unknown: 'Unknown',
};

export function RatingChart({ timeControl, data }: RatingChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)]">
        <p className="text-sm text-[var(--text-muted)]">
          No rating data available. Play some games first!
        </p>
      </div>
    );
  }

  const minRating = Math.min(...data.map((d) => d.rating));
  const maxRating = Math.max(...data.map((d) => d.rating));
  const padding = Math.max(50, (maxRating - minRating) * 0.1);

  return (
    <div className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-6">
      <h3 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">
        {timeControlLabels[timeControl]} Rating History
      </h3>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--panel-border)" opacity={0.5} />
            <XAxis
              dataKey="date"
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              axisLine={{ stroke: 'var(--panel-border)' }}
              tickLine={{ stroke: 'var(--panel-border)' }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis
              domain={[minRating - padding, maxRating + padding]}
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              axisLine={{ stroke: 'var(--panel-border)' }}
              tickLine={{ stroke: 'var(--panel-border)' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--panel-bg)',
                border: '1px solid var(--panel-border)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
              }}
              formatter={(value: number | undefined) => [value ?? 0, 'Rating']}
            />
            <Line
              type="monotone"
              dataKey="rating"
              stroke={timeControlColors[timeControl]}
              strokeWidth={2}
              dot={{ fill: timeControlColors[timeControl], strokeWidth: 0, r: 4 }}
              activeDot={{ r: 6, stroke: timeControlColors[timeControl], strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
