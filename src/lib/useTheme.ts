import { useCallback, useEffect, useState } from 'react';

export type ThemeId = 'filament' | 'daylight' | 'obsidian';

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  swatch: string;
  themeColor: string;
  description: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'filament',
    label: 'Filament',
    swatch: '#9A8CFF',
    themeColor: '#06060A',
    description: 'Nocturnal violet-black & teal cursor',
  },
  {
    id: 'daylight',
    label: 'Daylight',
    swatch: '#5B46E5',
    themeColor: '#F5F6FA',
    description: 'Crisp high-contrast paper light mode',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    swatch: '#38BDF8',
    themeColor: '#060A10',
    description: 'Deep navy terminal cyan & mint',
  },
];

const STORAGE_KEY = 'bhtce-theme';

function isThemeId(value: string | null): value is ThemeId {
  return value === 'filament' || value === 'daylight' || value === 'obsidian';
}

function readInitialTheme(): ThemeId {
  if (typeof window === 'undefined') return 'filament';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isThemeId(stored)) return stored;
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  return 'filament';
}

function applyThemeToDom(theme: ThemeId) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  const found = THEME_OPTIONS.find((item) => item.id === theme);
  if (meta && found) {
    meta.setAttribute('content', found.themeColor);
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeId>(readInitialTheme);

  useEffect(() => {
    applyThemeToDom(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
  }, []);

  return { theme, setTheme } as const;
}
