import { type FormEvent, useEffect, useMemo, useState } from 'react';

import { useSession } from '@/contexts';
import { fetchUserProfile } from '@/lib/api/chesscom';
import {
  getRatingHistory,
  getUserGames,
  importGames,
  syncLatestGames,
  type RatingHistory,
} from '@/store/repositories';
import type { ImportedGame } from '@/types';

import {
  ChartRange,
  type HomeTimeControl,
  filterHistoryByRange,
  filterRecentMatchesByRange,
} from './shared';

const PROFILE_AVATAR_KEY_PREFIX = 'dulchess-profile-avatar:';

function getCachedAvatar(username: string | null): string {
  if (!username) {
    return '/dulchess.png';
  }

  return localStorage.getItem(`${PROFILE_AVATAR_KEY_PREFIX}${username}`) || '/dulchess.png';
}

export function useHomeDashboard(initialControl: HomeTimeControl) {
  const { username, setUsername } = useSession();

  const [usernameInput, setUsernameInput] = useState(username ?? '');
  const [refreshVersion, setRefreshVersion] = useState(0);

  const [loadingImport, setLoadingImport] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const [ratingHistory, setRatingHistory] = useState<RatingHistory[]>([]);
  const [recentGames, setRecentGames] = useState<ImportedGame[]>([]);
  const [selectedControl, setSelectedControl] = useState<HomeTimeControl>(initialControl);
  const [selectedRange, setSelectedRange] = useState<ChartRange>(ChartRange.All);
  const [avatarUrl, setAvatarUrl] = useState<string>(getCachedAvatar(username));

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUsernameInput(username ?? '');
  }, [username]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!username) {
        setRatingHistory([]);
        setRecentGames([]);
        setAvatarUrl('/dulchess.png');
        return;
      }

      setAvatarUrl(getCachedAvatar(username));
      setError(null);
      setLoadingData(true);

      try {
        const [nextHistory, nextGames] = await Promise.all([
          getRatingHistory(username),
          getUserGames(username),
        ]);

        if (!active) {
          return;
        }

        setRatingHistory(nextHistory);
        setRecentGames(nextGames);
        setAvatarUrl(getCachedAvatar(username));
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load your dashboard.');
        }
      } finally {
        if (active) {
          setLoadingData(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [username, refreshVersion]);

  const normalizedInput = useMemo(() => usernameInput.trim().toLowerCase(), [usernameInput]);

  const activeHistory = useMemo(
    () =>
      ratingHistory.find((item) => item.timeControl === selectedControl) ?? {
        timeControl: selectedControl,
        data: [],
        currentRating: null,
      },
    [ratingHistory, selectedControl],
  );

  const rangedHistory = useMemo(
    () => filterHistoryByRange(activeHistory, selectedRange),
    [activeHistory, selectedRange],
  );

  const recentMatchesWindow = useMemo(
    () => filterRecentMatchesByRange(recentGames, selectedControl, selectedRange).slice(0, 11),
    [recentGames, selectedControl, selectedRange],
  );

  const recentMatches = useMemo(() => recentMatchesWindow.slice(0, 10), [recentMatchesWindow]);

  const runImport = async (targetUsername: string, mode: 'full' | 'latest' = 'full') => {
    setLoadingImport(true);
    setError(null);

    try {
      const summary =
        mode === 'latest' ? await syncLatestGames(targetUsername) : await importGames(targetUsername, 'all');

      const avatarKey = `${PROFILE_AVATAR_KEY_PREFIX}${summary.username}`;
      const hasCachedAvatar = localStorage.getItem(avatarKey) !== null;

      if (!hasCachedAvatar) {
        const profile = await fetchUserProfile(summary.username);

        if (profile?.avatar) {
          localStorage.setItem(avatarKey, profile.avatar);
          setAvatarUrl(profile.avatar);
        }
      }

      setUsername(summary.username);
      setRefreshVersion((value) => value + 1);
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : 'Import failed.');
    } finally {
      setLoadingImport(false);
    }
  };

  const onGuestImport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!normalizedInput) {
      setError('Please enter a username.');
      return;
    }

    await runImport(normalizedInput, 'full');
  };

  const onSyncCurrent = async () => {
    if (!username) {
      return;
    }

    await runImport(username, 'latest');
  };

  return {
    activeUser: username,
    usernameInput,
    setUsernameInput,
    loadingImport,
    loadingData,
    ratingHistory,
    selectedControl,
    setSelectedControl,
    selectedRange,
    setSelectedRange,
    avatarUrl,
    error,
    rangedHistory,
    recentMatches,
    recentMatchesWindow,
    onGuestImport,
    onSyncCurrent,
  };
}
