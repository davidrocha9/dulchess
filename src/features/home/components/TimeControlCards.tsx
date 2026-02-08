import { useHomeDashboardContext } from '@/features/home/HomeDashboardContext';
import { CONTROL_ICON, CONTROL_LABEL, CONTROL_ORDER } from '@/features/home/shared';

export function TimeControlCards() {
  const { ratingHistory, selectedControl, setSelectedControl, loadingData } = useHomeDashboardContext();

  return (
    <div className="mt-4 grid gap-3 md:grid-cols-4">
      {CONTROL_ORDER.map((control) => {
        const history = ratingHistory.find((item) => item.timeControl === control);
        const isActive = selectedControl === control;

        return (
          <button
            key={control}
            type="button"
            onClick={() => setSelectedControl(control)}
            className={`rounded-md border p-4 text-left transition ${
              isActive
                ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--app-bg)]'
                : 'border-[var(--panel-border)] bg-[var(--panel-bg)]'
            }`}
          >
            <p className="flex items-center gap-2 text-sm font-medium">
              <span>{CONTROL_ICON[control]}</span>
              <span>{CONTROL_LABEL[control]}</span>
            </p>
            {loadingData ? (
              <>
                <div className="mt-2 h-7 w-16 animate-pulse rounded bg-slate-500/20" />
                <div className="mt-2 h-3 w-24 animate-pulse rounded bg-slate-500/15" />
              </>
            ) : (
              <>
                <p className="mt-2 text-xl font-semibold">
                  {history?.currentRating !== null && history?.currentRating !== undefined
                    ? history.currentRating
                    : '--'}
                </p>
                <p
                  className={`mt-1 text-xs ${
                    isActive ? 'text-[var(--app-bg)]/80' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {history?.data.length ?? 0} games tracked
                </p>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
