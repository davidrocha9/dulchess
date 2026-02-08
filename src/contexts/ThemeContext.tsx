/* eslint-disable react-refresh/only-export-components */
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { applyThemeToDocument, loadThemeSetting, persistThemeSetting, resolveTheme } from '@/lib/theme';
import type { ThemeSetting } from '@/types';

interface ThemeContextValue {
  theme: ThemeSetting;
  isDarkMode: boolean;
  isThemeLoading: boolean;
  setTheme: (theme: ThemeSetting) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeSetting>('system');
  const [isThemeLoading, setIsThemeLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const stored = await loadThemeSetting();
        if (!active) return;
        setThemeState(stored);
        applyThemeToDocument(stored);
      } finally {
        if (active) {
          setIsThemeLoading(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (theme !== 'system') {
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDocument('system');
    media.addEventListener('change', onChange);

    return () => media.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = useCallback(async (nextTheme: ThemeSetting) => {
    setThemeState(nextTheme);
    applyThemeToDocument(nextTheme);
    await persistThemeSetting(nextTheme);
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextTheme: ThemeSetting = resolveTheme(theme) === 'dark' ? 'light' : 'dark';
    await setTheme(nextTheme);
  }, [setTheme, theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDarkMode: resolveTheme(theme) === 'dark',
      isThemeLoading,
      setTheme,
      toggleTheme,
    }),
    [isThemeLoading, setTheme, theme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useThemeContext must be used inside ThemeProvider');
  }

  return context;
}
