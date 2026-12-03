/**
 * Phase 1 engine contract.
 *
 * These types extend the frozen Stage 0 contract in `src/types/engine.ts`, which
 * is owned elsewhere and must not be edited on this branch. They live in
 * `src/engine/` so the core can ship without touching the shared contract or
 * any UI files.
 */

import type {
  ActionRecord,
  ActionStatus,
  ActionType,
  EngineState,
  InvariantId,
  InvariantResult,
} from '../types/engine';

export type { InvariantId };

export type CycleDirection = 'NEXT' | 'PREV';
export type CycleMode = 'LINEAR' | 'MRU';

/** Faults that deliberately break one specific invariant. */
export type FaultType = 'ORPHAN_NODE' | 'BROKEN_PREV_LINK' | 'INVALID_ACTIVE_TAB';

/**
 * A tab can be addressed by its stable id (`tab_2`) or by its 1-based position
 * in the tab strip (`2`). The command parser produces `tabIndex`; the engine
 * resolves it against the current tab order.
 */
export interface TabTarget {
  tabId?: string;
  tabIndex?: number;
}

export type EngineAction =
  | { type: 'VISIT'; url: string }
  | { type: 'BACK' }
  | { type: 'FORWARD' }
  | { type: 'OPEN_TAB'; url?: string }
  | ({ type: 'SWITCH_TAB' } & TabTarget)
  | { type: 'CYCLE_TAB'; direction: CycleDirection; mode: CycleMode }
  | ({ type: 'CLOSE_TAB' } & TabTarget)
  | { type: 'INJECT_FAULT'; fault: FaultType }
  | { type: 'REPAIR_STATE' }
  | { type: 'RESET' };

export interface ConsistencyFailure {
  id: InvariantId;
  /** Concrete diagnostic message suitable for display in an inspector. */
  message: string;
}

export interface ConsistencyReport {
  passed: boolean;
  /** Alias of `passed`, convenient for quick guards (`state.lastReport.allPassed`). */
  allPassed: boolean;
  checkedAt: number;
  durationMs: number;
  lastActionType: ActionType | null;
  total: number;
  passedCount: number;
  failedCount: number;
  results: InvariantResult[];
  failures: ConsistencyFailure[];
}

/** Engine state plus the last rejected-action diagnostic and report. */
export interface BrowserEngineState extends EngineState {
  lastError: string | null;
  /** Report produced by the most recent action (OK, BLOCKED or ERROR). */
  lastReport: ConsistencyReport;
}

export interface EngineDispatchResult {
  state: BrowserEngineState;
  status: ActionStatus;
  message: string;
  actionType: ActionType;
  tabId: string | null;
  truncatedCount: number;
  lastError: string | null;
  record: ActionRecord;
  report: ConsistencyReport;
}

export type ScriptLineStatus = ActionStatus | 'SYNTAX_ERROR';

export interface ScriptLineOutcome {
  lineNumber: number;
  input: string;
  status: ScriptLineStatus;
  message: string;
}

export interface ScriptRunOutcome {
  state: BrowserEngineState;
  lines: ScriptLineOutcome[];
}

export interface ParsedCommandResult {
  /** 1-based physical line number in the source script. */
  lineNumber: number;
  input: string;
  action: EngineAction | null;
  error: string | null;
}
