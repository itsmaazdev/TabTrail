import { useCallback, useEffect, useState } from 'react';

export type MotionMode = 'on' | 'reduced';

const STORAGE_KEY = 'bhtce-motion';

function readInitialMotion(): MotionMode {
  if (typeof window === 'undefined') return 'on';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'on' || stored === 'reduced') return stored;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'reduced';
    }
  } catch {
    // Ignore storage or matchMedia errors
  }
  return 'on';
}

export function useMotionPreference() {
  const [motionMode, setMotionMode] = useState<MotionMode>(readInitialMotion);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.motion = motionMode;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, motionMode);
    } catch {
      // Ignore storage write errors
    }
  }, [motionMode]);

  const toggleMotion = useCallback(() => {
    setMotionMode((prev) => (prev === 'on' ? 'reduced' : 'on'));
  }, []);

  return { motionMode, setMotionMode, toggleMotion } as const;
}
