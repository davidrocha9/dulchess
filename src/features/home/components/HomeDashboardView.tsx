import { useHomeDashboardContext } from '@/features/home/HomeDashboardContext';
import { MatchesSection } from '@/features/home/components/MatchesSection';
import { RatingEvolutionChart } from '@/features/home/components/RatingEvolutionChart';
import { TimeControlCards } from '@/features/home/components/TimeControlCards';

export function HomeDashboardView() {
  const { activeUser, avatarUrl, loadingImport, error, onSyncCurrent } = useHomeDashboardContext();

  if (!activeUser) {
    return null;
  }

  return (
    <section className="page-shell">
      <header className="panel p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={avatarUrl}
              alt={`${activeUser} profile`}
              className="h-12 w-12 rounded-full border border-[var(--panel-border)] object-cover"
            />
            <div>
              <h1 className="page-title">Welcome back, {activeUser}</h1>
              <p className="page-subtitle mt-1">Take a look at your rating evolution and recent matches.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onSyncCurrent()}
            disabled={loadingImport}
            className="btn-secondary"
          >
            {loadingImport ? 'Syncing...' : 'Sync Latest'}
          </button>
        </div>

        {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
      </header>

      <div className="panel p-6">
        <h2 className="text-base font-semibold">Rating evolution over time</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Choose a time control to see your rating movement by date.
        </p>

        <TimeControlCards />
        <RatingEvolutionChart />
        <MatchesSection />
      </div>
    </section>
  );
}
