/* eslint-disable react-refresh/only-export-components */
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

const USERNAME_STORAGE_KEY = 'dulchess-last-username';
const USERNAME_CHANGED_EVENT = 'username-changed';
const PROFILE_AVATAR_KEY_PREFIX = 'dulchess-profile-avatar:';
const DEFAULT_AVATAR_URL = '/dulchess.png';

interface SessionContextValue {
  username: string | null;
  profileName: string;
  avatarUrl: string;
  isLoggedIn: boolean;
  isSessionLoading: boolean;
  setUsername: (username: string) => void;
  clearUsername: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function readStoredUsername(): string | null {
  const saved = localStorage.getItem(USERNAME_STORAGE_KEY)?.trim().toLowerCase();
  return saved || null;
}

function getAvatarForUsername(username: string | null): string {
  if (!username) {
    return DEFAULT_AVATAR_URL;
  }

  return localStorage.getItem(`${PROFILE_AVATAR_KEY_PREFIX}${username}`) || DEFAULT_AVATAR_URL;
}

function emitUsernameChanged(detail: string | null): void {
  window.dispatchEvent(new CustomEvent<string | null>(USERNAME_CHANGED_EVENT, { detail }));
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [username, setUsernameState] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>(DEFAULT_AVATAR_URL);
  const [isSessionLoading, setIsSessionLoading] = useState(true);

  useEffect(() => {
    const savedUsername = readStoredUsername();
    setUsernameState(savedUsername);
    setAvatarUrl(getAvatarForUsername(savedUsername));
    setIsSessionLoading(false);
  }, []);

  useEffect(() => {
    const onUsernameChanged = (event: Event) => {
      const detail = (event as CustomEvent<string | null>).detail;

      if (typeof detail === 'string' && detail.trim()) {
        const normalized = detail.trim().toLowerCase();
        setUsernameState(normalized);
        setAvatarUrl(getAvatarForUsername(normalized));
        return;
      }

      const stored = readStoredUsername();
      setUsernameState(stored);
      setAvatarUrl(getAvatarForUsername(stored));
    };

    window.addEventListener(USERNAME_CHANGED_EVENT, onUsernameChanged as EventListener);
    return () =>
      window.removeEventListener(USERNAME_CHANGED_EVENT, onUsernameChanged as EventListener);
  }, []);

  const setUsername = (nextUsername: string) => {
    const normalized = nextUsername.trim().toLowerCase();

    if (!normalized) {
      return;
    }

    localStorage.setItem(USERNAME_STORAGE_KEY, normalized);
    setUsernameState(normalized);
    setAvatarUrl(getAvatarForUsername(normalized));
    emitUsernameChanged(normalized);
  };

  const clearUsername = () => {
    localStorage.removeItem(USERNAME_STORAGE_KEY);
    setUsernameState(null);
    setAvatarUrl(DEFAULT_AVATAR_URL);
    emitUsernameChanged(null);
  };

  const value = useMemo<SessionContextValue>(
    () => ({
      username,
      profileName: username ?? 'Guest',
      avatarUrl,
      isLoggedIn: username !== null,
      isSessionLoading,
      setUsername,
      clearUsername,
    }),
    [avatarUrl, isSessionLoading, username],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error('useSession must be used inside SessionProvider');
  }

  return context;
}
