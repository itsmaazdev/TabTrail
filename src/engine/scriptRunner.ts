import type { BrowserEngineState, ScriptLineOutcome, ScriptRunOutcome } from './contract';
import { dispatchEngineAction } from './browserEngine';
import { parseCommands } from './commandParser';

/** Default demo script shown in the inspector's batch panel. */
export const EXAMPLE_SCRIPT = `# Deterministic replay — one command per line
VISIT google.com
VISIT youtube.com
VISIT github.com
BACK
VISIT wikipedia.org
NEW_TAB python.org
SWITCH 1
BACK
`;

/**
 * Parses and executes a script line by line against rolling state. Invalid
 * lines are reported as SYNTAX_ERROR while every valid line still runs, so one
 * typo never blocks the rest of the script. 1-based indices resolve against
 * the tabs that exist at the moment that line executes.
 */
export function runCommandScript(
  state: BrowserEngineState,
  script: string,
): ScriptRunOutcome {
  const parsed = parseCommands(script);
  const lines: ScriptLineOutcome[] = [];
  let current = state;

  for (const line of parsed) {
    if (!line.action) {
      lines.push({
        lineNumber: line.lineNumber,
        input: line.input,
        status: 'SYNTAX_ERROR',
        message: line.error ?? 'Syntax error',
      });
      continue;
    }

    const result = dispatchEngineAction(current, line.action);
    current = result.state;
    lines.push({
      lineNumber: line.lineNumber,
      input: line.input,
      status: result.status,
      message: result.message,
    });
  }

  return { state: current, lines };
}
