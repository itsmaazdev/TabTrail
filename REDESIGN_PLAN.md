# BHTCE — Redesign Plan

**Design & Prompt Specification**
Status: proposal, no code changed.
Audience: the three implementation passes that follow.
Owner: Product Design + Frontend Architecture.

---

## 0. Scope and guardrails (read before anything else)

This document plans a visual and structural redesign of the **Browser History & Tab Cycle Engine** UI. It does **not** propose changes to the engine.

**Frozen — never edited by any pass in this plan**

| Path | Why |
| --- | --- |
| `src/types/engine.ts` | Frozen Stage 0 contract, explicitly marked frozen. |
| `src/engine/contract.ts`, `browserEngine.ts`, `invariants.ts`, `persistence.ts`, `commandParser.ts`, `scriptRunner.ts`, `batch.ts`, `urlValidator.ts`, `url.ts`, `engine.ts`, `index.ts` | The entire deterministic core and its helpers. |
| `src/engine/*.test.ts`, `src/components/browser/NavigationBar.test.tsx` | The 86-test baseline that defines "zero regression". |

**Baseline to preserve, measured before this document was written**

- `npx tsc --noEmit` → exit 0.
- `npx vitest run` → 5 files, **86/86 tests passing**, 0 skipped.
- `npm run build` is the release check (`tsc -b && vite build`).

**What the redesign may touch:** `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html`, `src/components/**` (new files, plus restyling of existing ones), and new `src/content/**`, `src/lib/**` modules.
**No new runtime dependencies.** No version bumps. No lockfile regeneration. No component library. Tailwind v4 utilities and hand-built primitives only.

---

## 0.1 Repository scan — what actually exists today

**Stack.** React 19.3, TypeScript 7, Vite 8.4, Tailwind CSS v4 (`@import "tailwindcss"` + `@tailwindcss/vite`), Vitest 5, `lucide-react` icons, and one third-party UI library: `@sinm/react-chrome-tabs` for the tab strip.

**State engine (unchanged, and the product).**

- `dispatchEngineAction(state, action) → EngineDispatchResult` is a pure value-in/value-out reducer; every action — OK, BLOCKED or ERROR — appends exactly one `ActionRecord` with a strictly increasing `seq`.
- Each tab holds a normalized `nodes` map plus `headId` / `tailId` / `currentId`: a true doubly linked history chain, JSON-serializable for React and `localStorage`.
- `state.mruOrder` is most-recent-first and must contain exactly the same id set as `state.tabs`.
- `CYCLE_TAB` with `mode: 'LINEAR'` walks `state.tabs` order; with `mode: 'MRU'` it walks `mruOrder`, where `NEXT` goes one step older and `PREV` wraps to the least recently used tab. Cycling is **BLOCKED** with ≤ 1 tab open.
- `VISIT` **always** appends a fresh node at the tail and deletes every forward node, reporting `truncatedCount`. There is no de-duplication of repeated URLs.
- Scripts (`runCommandScript`) execute line by line, 1-based indices resolve against tabs that exist *at that line*, and a bad line reports `SYNTAX_ERROR` without stopping later lines.
- Persistence validates the stored envelope including `lastReport`; anything malformed falls back to a clean initial state.

**The six invariants (the product's headline claim).**

| ID | Label | Meaning |
| --- | --- | --- |
| `INV_ACTIVE_TAB_EXISTS` | Active tab exists | ≥ 1 tab and `activeTabId` resolves. |
| `INV_UNIQUE_TAB_IDS` | Unique tab IDs & MRU sync | No duplicates; `mruOrder` is the same id set. |
| `INV_POINTER_VALIDITY` | Head / tail / current pointers | Every cursor points at an existing node; empty history has null pointers; `head.prevId` and `tail.nextId` are null. |
| `INV_DLL_SYMMETRY` | Doubly linked list symmetry | Acyclic, `prevId`/`nextId` agree, every node reachable from `head`. |
| `INV_FORWARD_TRUNCATION` | Forward history truncation | After `VISIT`, current is the tail with no forward node. Checked only after a successful `VISIT`; "N/A" otherwise. |
| `INV_ACTION_LOG_MONOTONIC` | Action log monotonic | `actionLog[i].seq === i + 1`. |

**Fault lab.** `INJECT_FAULT` supports `ORPHAN_NODE`, `BROKEN_PREV_LINK`, `INVALID_ACTIVE_TAB`; each breaks exactly one target invariant. `REPAIR_STATE` rebuilds pointers, drops orphans and restores 6/6; `RESET` returns a fresh session.

**Current component tree.**

```text
App                                  header, invariant pill, RESET, decorative radial gradient
├── header
│   ├── shield logo + H1 + subtitle
│   ├── "6/6 Invariants OK" pill  (or "Consistency Violation")
│   └── Reset Session button
└── main (grid: 58fr / 42fr at xl only)
    ├── BrowserShell                 rounded-2xl card, own footer
    │   ├── TabStrip                 @sinm/react-chrome-tabs + "MRU Tab 1 › Tab 2" text line
    │   ├── NavigationBar            back / forward / reload, address form, LINEAR|MRU segmented, cycle chevrons, New tab
    │   ├── error banner (conditional, rose)
    │   ├── PageView                 avatar initial, metrics chips, horizontal "History chain" pills
    │   └── footer                    status dot + last message + "x/6 checks"
    └── InspectorPanel               tab switcher: log · consistency · state · batch  (default: log)
        ├── ActionLogPanel           newest-first table, capped at 150, 7 columns, 9–11px
        ├── ConsistencyPanel         6 invariant rows + repair + "Demo fault injection"
        ├── StatePanel               chips, duplicate chain, per-tab independence, MRU list, counters, raw JSON
        └── BatchConsole             script textarea (EXAMPLE_SCRIPT) + execution trace
```

Everything the engine computes is displayed, and displayed more than once. That is the central finding.

---

