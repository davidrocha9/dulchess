import { GamesFilters, GamesList, GamesPagination } from '@/features/games/components';
import { useGamesBrowser } from '@/features/games/useGamesBrowser';

export function GamesPage() {
  const {
    loading,
    error,
    games,
    username,
    playerColor,
    timeControl,
    page,
    pageSize,
    total,
    totalPages,
    summary,
    updateParam,
    setPage,
  } = useGamesBrowser();

  return (
    <section className="page-shell">
      <GamesFilters
        summary={summary}
        username={username}
        playerColor={playerColor}
        timeControl={timeControl}
        onChange={updateParam}
      />

      {error ? <p className="px-1 text-sm text-rose-600">{error}</p> : null}

      <GamesList games={games} loading={loading} />

      <GamesPagination
        page={page}
        totalPages={totalPages}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
      />
    </section>
  );
}
