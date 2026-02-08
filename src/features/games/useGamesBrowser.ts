import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { getGamesPage } from '@/store/repositories';
import type { PaginatedGames, PlayerColor, TimeControlCategory } from '@/types';

import { DEFAULT_GAMES_PAGE_SIZE, parsePageParam } from './shared';

function createEmptyResult(): PaginatedGames {
  return {
    items: [],
    total: 0,
    page: 1,
    pageSize: DEFAULT_GAMES_PAGE_SIZE,
    totalPages: 1,
  };
}

export function useGamesBrowser() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PaginatedGames>(createEmptyResult());

  const username = searchParams.get('username') ?? undefined;
  const trimmedUsername = username?.trim() || undefined;
  const playerColor = (searchParams.get('color') as PlayerColor | 'all' | null) ?? 'all';
  const timeControl =
    (searchParams.get('timeControl') as TimeControlCategory | 'all' | null) ?? 'all';
  const page = parsePageParam(searchParams.get('page'));

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!hasLoadedOnce) {
        setLoading(true);
      }
      setError(null);

      try {
          const paged = await getGamesPage(
          { username: trimmedUsername, playerColor, timeControl },
          { page, pageSize: DEFAULT_GAMES_PAGE_SIZE },
        );

        if (!active) {
          return;
        }

        setResult(paged);

        if (paged.page !== page) {
          const next = new URLSearchParams();
          if (trimmedUsername) {
            next.set('username', trimmedUsername);
          }
          if (playerColor !== 'all') {
            next.set('color', playerColor);
          }
          if (timeControl !== 'all') {
            next.set('timeControl', timeControl);
          }
          if (paged.page > 1) {
            next.set('page', String(paged.page));
          }
          setSearchParams(next, { replace: true });
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load games.');
        }
      } finally {
        if (active) {
          setLoading(false);
          setHasLoadedOnce(true);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [hasLoadedOnce, page, playerColor, setSearchParams, timeControl, trimmedUsername]);

  const summary = useMemo(() => {
    return result.total.toLocaleString();
  }, [result.total]);

  const updateParam = (key: string, value: string, resetPage = true) => {
    const next = new URLSearchParams(searchParams);

    if (value === 'all' || value === '') {
      next.delete(key);
    } else {
      next.set(key, value);
    }

    if (resetPage) {
      next.delete('page');
    }

    setSearchParams(next);
  };

  const setPage = (nextPage: number) => {
    const safePage = Math.min(Math.max(1, nextPage), result.totalPages);
    const next = new URLSearchParams(searchParams);

    if (safePage <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(safePage));
    }

    setSearchParams(next);
  };

  return {
    loading,
    error,
    games: result.items,
    username,
    playerColor,
    timeControl,
    page: result.page,
    pageSize: result.pageSize,
    total: result.total,
    totalPages: result.totalPages,
    summary,
    updateParam,
    setPage,
  };
}
