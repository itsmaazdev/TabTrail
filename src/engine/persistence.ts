import type { ActionRecord, EngineState, HistoryNode, Tab, TabHistory } from '../types/engine';
import type { BrowserEngineState, ConsistencyReport } from './contract';

export const STORAGE_KEY = 'bhtce_state_v1';

interface StoredEnvelope {
  version: 1;
  state: EngineState;
  savedAt: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

function isHistoryNode(value: unknown): value is HistoryNode {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.url === 'string' &&
    typeof value.title === 'string' &&
    typeof value.visitedAt === 'number' &&
    isNullableString(value.prevId) &&
    isNullableString(value.nextId)
  );
}

function isTabHistory(value: unknown): value is TabHistory {
  if (!isRecord(value)) return false;
  if (!isRecord(value.nodes)) return false;
  if (!Object.values(value.nodes).every(isHistoryNode)) return false;
  return (
    isNullableString(value.headId) &&
    isNullableString(value.tailId) &&
    isNullableString(value.currentId)
  );
}

function isTab(value: unknown): value is Tab {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.createdAt === 'number' &&
    isTabHistory(value.history)
  );
}

function isActionRecord(value: unknown): value is ActionRecord {
  if (!isRecord(value)) return false;
  if (!isRecord(value.invariantSummary)) return false;
  const summary = value.invariantSummary;
  return (
    typeof value.seq === 'number' &&
    typeof value.timestamp === 'number' &&
    typeof value.actionType === 'string' &&
    isNullableString(value.tabId) &&
    isNullableString(value.payload) &&
    (value.status === 'OK' || value.status === 'BLOCKED' || value.status === 'ERROR') &&
    typeof value.message === 'string' &&
    typeof value.truncatedCount === 'number' &&
    typeof summary.total === 'number' &&
    typeof summary.passed === 'number' &&
    typeof summary.failed === 'number' &&
    Array.isArray(summary.failedIds)
  );
}

function isEngineState(value: unknown): value is EngineState {
  if (!isRecord(value)) return false;
  if (!Array.isArray(value.tabs) || !value.tabs.every(isTab)) return false;
  if (typeof value.activeTabId !== 'string') return false;
  if (!Array.isArray(value.mruOrder) || !value.mruOrder.every((id) => typeof id === 'string')) {
    return false;
  }
  if (!Array.isArray(value.actionLog) || !value.actionLog.every(isActionRecord)) return false;
  if (typeof value.seqCounter !== 'number') return false;
  const nextIds = value.nextIds;
  return (
    isRecord(nextIds) && typeof nextIds.tab === 'number' && typeof nextIds.node === 'number'
  );
}

export function serializeState(state: EngineState): string {
  const envelope: StoredEnvelope = { version: 1, state, savedAt: Date.now() };
  return JSON.stringify(envelope);
}

/** Defensive parse — returns null for anything that is not a v1 session. */
export function parseState(raw: string | null): EngineState | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1) return null;
    return isEngineState(parsed.state) ? parsed.state : null;
  } catch {
    return null;
  }
}

export function loadState(): EngineState | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveState(state: EngineState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch {
    // Storage can be unavailable (private mode / quota). The in-memory
    // session keeps working; persistence is best-effort.
  }
}

function isInvariantResult(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.passed === 'boolean' &&
    typeof value.detail === 'string'
  );
}

function isConsistencyFailure(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string' && typeof value.message === 'string';
}

function isConsistencyReport(value: unknown): value is ConsistencyReport {
  if (!isRecord(value)) return false;
  if (typeof value.passed !== 'boolean' || typeof value.allPassed !== 'boolean') return false;
  if (typeof value.checkedAt !== 'number' || typeof value.durationMs !== 'number') return false;
  if (!isNullableString(value.lastActionType)) return false;
  if (
    typeof value.total !== 'number' ||
    typeof value.passedCount !== 'number' ||
    typeof value.failedCount !== 'number'
  ) {
    return false;
  }
  return (
    Array.isArray(value.results) &&
    value.results.every(isInvariantResult) &&
    Array.isArray(value.failures) &&
    value.failures.every(isConsistencyFailure)
  );
}

function isBrowserEngineState(value: unknown): value is BrowserEngineState {
  if (!isEngineState(value)) return false;
  if (!isRecord(value)) return false;
  const lastError = value.lastError;
  return (
    (lastError === null || typeof lastError === 'string') &&
    isConsistencyReport(value.lastReport)
  );
}

/** Phase 1 parse: validates the v1 envelope and the `lastError` field. */
export function parseBrowserState(raw: string | null): BrowserEngineState | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1) return null;
    return isBrowserEngineState(parsed.state) ? parsed.state : null;
  } catch {
    return null;
  }
}

export function loadBrowserState(): BrowserEngineState | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseBrowserState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveBrowserState(state: BrowserEngineState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeState(state));
  } catch {
    // Best-effort persistence; storage may be unavailable or full.
  }
}
