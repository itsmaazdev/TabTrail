import { useCallback, useEffect, useState } from 'react';

export type ThemeId = 'editorial' | 'swiss' | 'precision' | 'bento';

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  swatch: string;
  themeColor: string;
  description: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'editorial',
    label: 'Editorial Plum',
    swatch: '#521E82',
    themeColor: '#FAF8F6',
    description: 'Warm ivory #FAF8F6 · royal plum #521E82 · Source Serif 4',
  },
  {
    id: 'swiss',
    label: 'Swiss Lab',
    swatch: '#059669',
    themeColor: '#FAFAFA',
    description: 'Warm-white #FAFAFA · dot-grid canvas · punchy signals',
  },
  {
    id: 'precision',
    label: 'Precision Dark',
    swatch: '#22D3EE',
    themeColor: '#09090B',
    description: 'Obsidian #09090B · 1px borders · indigo & electric cyan',
  },
  {
    id: 'bento',
    label: 'Bento Deck',
    swatch: '#818CF8',
    themeColor: '#080A12',
    description: 'macOS chrome · glass Bento cards · cursor border glow',
  },
];

const STORAGE_KEY = 'bhtce-theme';

function isThemeId(value: string | null): value is ThemeId {
  return value === 'editorial' || value === 'precision' || value === 'swiss' || value === 'bento';
}

function readInitialTheme(): ThemeId {
  if (typeof window === 'undefined') return 'editorial';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isThemeId(stored)) return stored;
  } catch {
    // Ignore storage read errors in restricted contexts
  }
  return 'editorial';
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
