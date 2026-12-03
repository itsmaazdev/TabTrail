/**
 * FROZEN CONTRACT — Stage 0.
 * Every branch codes against these types; they must not diverge.
 */

export type ActionType =
  | 'VISIT'
  | 'RELOAD'
  | 'BACK'
  | 'FORWARD'
  | 'OPEN_TAB'
  | 'SWITCH_TAB'
  | 'CYCLE_TAB'
  | 'CLOSE_TAB'
  | 'INJECT_FAULT'
  | 'REPAIR'
  | 'RESET';

export type ActionStatus = 'OK' | 'BLOCKED' | 'ERROR';

export interface HistoryNode {
  id: string;
  url: string;
  title: string;
  visitedAt: number;
  prevId: string | null;
  nextId: string | null;
}

/**
 * Per-tab history stored as a normalized node map plus head/tail/current
 * cursors. This keeps the state JSON-serializable for React and localStorage
 * while preserving true O(1) doubly linked list semantics.
 */
export interface TabHistory {
  nodes: Record<string, HistoryNode>;
  headId: string | null;
  tailId: string | null;
  currentId: string | null;
}

export interface Tab {
  id: string;
  createdAt: number;
  history: TabHistory;
}

export type InvariantId =
  | 'INV_ACTIVE_TAB_EXISTS'
  | 'INV_UNIQUE_TAB_IDS'
  | 'INV_POINTER_VALIDITY'
  | 'INV_DLL_SYMMETRY'
  | 'INV_FORWARD_TRUNCATION'
  | 'INV_ACTION_LOG_MONOTONIC';

export interface InvariantResult {
  id: InvariantId;
  title: string;
  passed: boolean;
  detail: string;
}

export interface InvariantSummary {
  total: number;
  passed: number;
  failed: number;
  failedIds: InvariantId[];
}

export interface ActionRecord {
  /** Strictly increasing by exactly 1, starting at 1. */
  seq: number;
  timestamp: number;
  actionType: ActionType;
  tabId: string | null;
  payload: string | null;
  status: ActionStatus;
  message: string;
  truncatedCount: number;
  invariantSummary: InvariantSummary;
}

export interface EngineState {
  tabs: Tab[];
  activeTabId: string;
  /** Most-recently-used tab ids, most recent first. Same id set as `tabs`. */
  mruOrder: string[];
  /** Append-only chronological trace. */
  actionLog: ActionRecord[];
  seqCounter: number;
  nextIds: { tab: number; node: number };
}

export interface ActionResult {
  /** State after the action (unchanged for BLOCKED / ERROR). */
  state: EngineState;
  record: ActionRecord;
  status: ActionStatus;
  message: string;
  tabId: string | null;
  truncatedCount: number;
  invariants: InvariantResult[];
}

export interface BatchLineResult {
  /** 1-based source line number. */
  index: number;
  input: string;
  status: ActionStatus;
  ok: boolean;
  message: string;
}

export interface BatchResult {
  state: EngineState;
  results: BatchLineResult[];
}
