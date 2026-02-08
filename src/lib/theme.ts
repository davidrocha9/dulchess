import { getThemeSetting, setThemeSetting } from '@/store/db';
import type { ThemeSetting } from '@/types';

const STORAGE_KEY = 'dulchess-theme';

export async function loadThemeSetting(): Promise<ThemeSetting> {
  try {
    return await getThemeSetting();
  } catch {
    const fromStorage = localStorage.getItem(STORAGE_KEY);
    if (fromStorage === 'light' || fromStorage === 'dark' || fromStorage === 'system') {
      return fromStorage;
    }

    return 'system';
  }
}

export async function persistThemeSetting(theme: ThemeSetting): Promise<void> {
  localStorage.setItem(STORAGE_KEY, theme);
  await setThemeSetting(theme);
}

export function resolveTheme(theme: ThemeSetting): 'light' | 'dark' {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  return theme;
}

export function applyThemeToDocument(theme: ThemeSetting): void {
  const resolved = resolveTheme(theme);

  document.documentElement.classList.toggle('dark', resolved === 'dark');
}
