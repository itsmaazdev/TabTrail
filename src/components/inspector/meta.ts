import type { ActionStatus, ActionType } from '../../types/engine';

export { INVARIANT_LABELS } from '../../engine/invariants';

export const ACTION_TONES: Record<ActionType, string> = {
  VISIT: 'border-sky-400/25 bg-sky-400/10 text-sky-300',
  RELOAD: 'border-cyan-400/25 bg-cyan-400/10 text-cyan-300',
  BACK: 'border-indigo-400/25 bg-indigo-400/10 text-indigo-300',
  FORWARD: 'border-violet-400/25 bg-violet-400/10 text-violet-300',
  OPEN_TAB: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  SWITCH_TAB: 'border-teal-400/25 bg-teal-400/10 text-teal-300',
  CYCLE_TAB: 'border-lime-400/25 bg-lime-400/10 text-lime-300',
  CLOSE_TAB: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  INJECT_FAULT: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
  REPAIR: 'border-fuchsia-400/25 bg-fuchsia-400/10 text-fuchsia-300',
  RESET: 'border-slate-400/25 bg-slate-400/10 text-slate-300',
};

export const STATUS_TONES: Record<ActionStatus, string> = {
  OK: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  BLOCKED: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  ERROR: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
};

export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const millis = String(date.getMilliseconds()).padStart(3, '0');
  return `${hours}:${minutes}:${seconds}.${millis}`;
}
