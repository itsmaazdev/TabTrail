import type { ActionStatus, ActionType } from '../../types/engine';

export { INVARIANT_LABELS } from '../../engine/invariants';

export const ACTION_TONES: Record<ActionType, string> = {
  VISIT: 'border-transparent bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]',
  RELOAD: 'border-transparent bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]',
  BACK: 'border-transparent bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]',
  FORWARD: 'border-transparent bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]',
  OPEN_TAB: 'border-transparent bg-[var(--studio-now-pill-bg)] text-[var(--studio-now-text)]',
  SWITCH_TAB: 'border-transparent bg-[var(--studio-now-pill-bg)] text-[var(--studio-now-text)]',
  CYCLE_TAB: 'border-transparent bg-[var(--studio-now-pill-bg)] text-[var(--studio-now-text)]',
  CLOSE_TAB: 'border-transparent bg-[var(--studio-now-pill-bg)] text-[var(--studio-now-text)]',
  INJECT_FAULT: 'border-fail/30 bg-fail/10 text-fail',
  REPAIR: 'border-[var(--studio-mint-border)] bg-[var(--studio-mint-bg)] text-[var(--studio-mint-text)]',
  RESET: 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]',
};

export const STATUS_TONES: Record<ActionStatus, string> = {
  OK: 'border-[var(--studio-mint-border)] bg-[var(--studio-mint-bg)] text-[var(--studio-mint-text)]',
  BLOCKED: 'border-[var(--studio-now-border)]/35 bg-[var(--studio-now-pill-bg)] text-[var(--studio-now-text)]',
  ERROR: 'border-fail/35 bg-fail/10 text-fail',
};

export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const millis = String(date.getMilliseconds()).padStart(3, '0');
  return `${hours}:${minutes}:${seconds}.${millis}`;
}
