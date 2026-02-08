import { useHomeDashboardContext } from '@/features/home/HomeDashboardContext';

export function GuestHomeView() {
  const { usernameInput, setUsernameInput, loadingImport, error, onGuestImport } = useHomeDashboardContext();

  return (
    <section className="page-shell md:grid-cols-[1.1fr,0.9fr]">
      <div className="panel p-6 md:p-8">
        <h1 className="page-title">Start improving with your own games</h1>
        <p className="page-subtitle mt-2">
          Connect your Chess.com username and get a personalized training experience in minutes.
        </p>

        <form onSubmit={onGuestImport} className="mt-6 grid gap-4 md:max-w-xl">
          <label className="field-label">
            <span>Chess.com username</span>
            <input
              required
              value={usernameInput}
              onChange={(event) => setUsernameInput(event.target.value)}
              placeholder="chesscom_username"
              className="field-control"
            />
          </label>

          <button type="submit" disabled={loadingImport} className="btn-primary w-fit">
            {loadingImport ? 'Importing...' : 'Import My Games'}
          </button>
        </form>

        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
      </div>

      <div className="panel p-6">
        <h2 className="text-base font-semibold">What you’ll get</h2>
        <ul className="mt-3 grid gap-2 text-sm text-[var(--text-muted)]">
          <li>• Clear performance trends from your actual games.</li>
          <li>• Focused puzzle practice built from your own mistakes.</li>
          <li>• A faster path to consistent rating improvement.</li>
        </ul>
      </div>
    </section>
  );
}
