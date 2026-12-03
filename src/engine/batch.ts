import type { ActionResult, BatchLineResult, BatchResult, EngineState } from '../types/engine';
import {
  closeTab,
  cycleTab,
  DEFAULT_PAGE,
  goBack,
  goForward,
  openTab,
  repairState,
  resetState,
  switchTab,
  visit,
} from './engine';

/** Default demo script shown in the batch console. */
export const EXAMPLE_SCRIPT = `# Deterministic replay — one command per line
VISIT google.com
VISIT youtube.com
VISIT github.com
BACK
VISIT wikipedia.org
FORWARD
OPEN_TAB python.org
SWITCH_TAB tab_1
BACK
`;

export function resolveTabRef(reference: string): string {
  const trimmed = reference.trim();
  if (/^\d+$/.test(trimmed)) return `tab_${trimmed}`;
  const match = /^tab[\s_-]?(\d+)$/i.exec(trimmed);
  return match ? `tab_${match[1]}` : trimmed;
}

function executeLine(state: EngineState, input: string): ActionResult | null {
  const visitMatch = /^VISIT\s+(.+)$/i.exec(input);
  if (visitMatch) return visit(state, visitMatch[1]);

  if (/^BACK$/i.test(input)) return goBack(state);
  if (/^FORWARD$/i.test(input)) return goForward(state);

  const openMatch = /^OPEN_TAB(?:\s+(.+))?$/i.exec(input);
  if (openMatch) {
    const target = openMatch[1] ? openMatch[1].trim() : DEFAULT_PAGE;
    return openTab(state, target);
  }

  const switchMatch = /^SWITCH_TAB\s+(\S+)$/i.exec(input);
  if (switchMatch) return switchTab(state, resolveTabRef(switchMatch[1]));

  const cycleMatch = /^CYCLE(?:_TAB)?\s+(NEXT|PREV)(?:\s+(LINEAR|MRU))?$/i.exec(input);
  if (cycleMatch) {
    const direction = cycleMatch[1].toUpperCase() as 'NEXT' | 'PREV';
    const mode = (cycleMatch[2]?.toUpperCase() ?? 'LINEAR') as 'LINEAR' | 'MRU';
    return cycleTab(state, direction, mode);
  }

  const closeMatch = /^CLOSE_TAB(?:\s+(\S+))?$/i.exec(input);
  if (closeMatch) {
    return closeTab(state, closeMatch[1] ? resolveTabRef(closeMatch[1]) : undefined);
  }

  if (/^REPAIR$/i.test(input)) return repairState(state);
  if (/^RESET$/i.test(input)) return resetState(state);

  return null;
}

/**
 * Executes a batch script sequentially. Blank lines and `#` / `//` comments are
 * skipped; unknown commands report an error line without mutating state.
 */
export function runBatch(state: EngineState, script: string): BatchResult {
  const results: BatchLineResult[] = [];
  let current = state;

  script.split(/\r?\n/).forEach((line, index) => {
    const input = line.trim();
    if (!input || input.startsWith('#') || input.startsWith('//')) return;

    const result = executeLine(current, input);
    if (!result) {
      results.push({
        index: index + 1,
        input,
        status: 'ERROR',
        ok: false,
        message: `Unrecognised command "${input}"`,
      });
      return;
    }
    current = result.state;
    results.push({
      index: index + 1,
      input,
      status: result.status,
      ok: result.status === 'OK',
      message: result.message,
    });
  });

  return { state: current, results };
}
