import type { EngineAction, ParsedCommandResult, TabTarget } from './contract';

interface LineParse {
  action: EngineAction | null;
  error: string | null;
}

type TargetParse =
  | { ok: true; target: TabTarget }
  | { ok: false; error: string };

function parseTarget(token: string): TargetParse {
  if (/^-?\d+$/.test(token)) {
    const index = Number(token);
    if (!Number.isInteger(index) || index < 1) {
      return {
        ok: false,
        error: `Tab index "${token}" must be a 1-based positive integer`,
      };
    }
    return { ok: true, target: { tabIndex: index } };
  }

  if (/^-?\d*\.\d+$/.test(token)) {
    return {
      ok: false,
      error: `Tab index "${token}" must be a 1-based positive integer`,
    };
  }

  return { ok: true, target: { tabId: token } };
}

function parseLine(input: string): LineParse {
  const tokens = input.split(/\s+/);
  const command = (tokens[0] ?? '').toUpperCase();
  const args = tokens.slice(1);

  switch (command) {
    case 'VISIT':
      return args.length === 1
        ? { action: { type: 'VISIT', url: args[0] }, error: null }
        : { action: null, error: 'VISIT requires exactly one URL' };

    case 'BACK':
    case 'FORWARD':
      return args.length === 0
        ? { action: { type: command }, error: null }
        : { action: null, error: `${command} takes no arguments` };

    case 'NEW_TAB':
      if (args.length > 1) {
        return { action: null, error: 'NEW_TAB accepts at most one URL' };
      }
      return args.length === 1
        ? { action: { type: 'OPEN_TAB', url: args[0] }, error: null }
        : { action: { type: 'OPEN_TAB' }, error: null };

    case 'SWITCH': {
      if (args.length !== 1) {
        return { action: null, error: 'SWITCH requires one tab index or tab id' };
      }
      const parsed = parseTarget(args[0]);
      if (!parsed.ok) return { action: null, error: parsed.error };
      return { action: { type: 'SWITCH_TAB', ...parsed.target }, error: null };
    }

    case 'CLOSE': {
      if (args.length > 1) {
        return { action: null, error: 'CLOSE accepts at most one tab index or tab id' };
      }
      if (args.length === 0) {
        return { action: { type: 'CLOSE_TAB' }, error: null };
      }
      const parsed = parseTarget(args[0]);
      if (!parsed.ok) return { action: null, error: parsed.error };
      return { action: { type: 'CLOSE_TAB', ...parsed.target }, error: null };
    }

    case 'CYCLE_NEXT':
    case 'CYCLE_PREV': {
      if (args.length > 1) {
        return {
          action: null,
          error: `${command} accepts at most one mode (LINEAR or MRU)`,
        };
      }
      const direction = command === 'CYCLE_NEXT' ? 'NEXT' : 'PREV';
      if (args.length === 0) {
        return {
          action: { type: 'CYCLE_TAB', direction, mode: 'LINEAR' },
          error: null,
        };
      }
      const mode = args[0].toUpperCase();
      if (mode !== 'LINEAR' && mode !== 'MRU') {
        return {
          action: null,
          error: `${command} mode must be LINEAR or MRU (received "${args[0]}")`,
        };
      }
      return {
        action: { type: 'CYCLE_TAB', direction, mode },
        error: null,
      };
    }

    default:
      return { action: null, error: `Unknown command "${tokens[0]}"` };
  }
}

/**
 * Parses a line-by-line script. Blank lines and `#` comments are skipped;
 * every other line produces one result, including malformed commands. This
 * function never throws.
 */
export function parseCommands(script: string): ParsedCommandResult[] {
  const results: ParsedCommandResult[] = [];

  script.split(/\r?\n/).forEach((raw, index) => {
    const input = raw.trim();
    if (!input || input.startsWith('#')) return;

    const parsed = parseLine(input);
    results.push({
      lineNumber: index + 1,
      input,
      action: parsed.action,
      error: parsed.error,
    });
  });

  return results;
}
