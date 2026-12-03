import type { ActionStatus, ActionType } from '../../types/engine';

export { INVARIANT_LABELS } from '../../engine/invariants';

export const ACTION_TONES: Record<ActionType, string> = {
  VISIT: 'border-filament/35 bg-filament-quiet text-filament',
  RELOAD: 'border-filament/35 bg-filament-quiet text-filament',
  BACK: 'border-filament/35 bg-filament-quiet text-filament',
  FORWARD: 'border-filament/35 bg-filament-quiet text-filament',
  OPEN_TAB: 'border-cursor/35 bg-cursor-quiet text-cursor',
  SWITCH_TAB: 'border-cursor/35 bg-cursor-quiet text-cursor',
  CYCLE_TAB: 'border-cursor/35 bg-cursor-quiet text-cursor',
  CLOSE_TAB: 'border-warn/35 bg-warn/10 text-warn',
  INJECT_FAULT: 'border-fail/35 bg-fail/10 text-fail',
  REPAIR: 'border-pass/35 bg-pass/10 text-pass',
  RESET: 'border-line-strong bg-surface-2 text-ink-2',
};

export const STATUS_TONES: Record<ActionStatus, string> = {
  OK: 'border-pass/35 bg-pass/10 text-pass',
  BLOCKED: 'border-warn/35 bg-warn/10 text-warn',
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
