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

## 1. Critique: hierarchy and UX friction

### 1.1 Structural read

The current UI is **two sibling applications side by side**, not one product with a focal point.

- The left column (`BrowserShell`) is a browser *costume*: third-party tab chrome, a browser toolbar, a fake page, a footer.
- The right column (`InspectorPanel`) is the *actual instrument*: log, invariants, state, batch.
- The engine's signature mechanic — the doubly linked chain and the live MRU queue — is therefore split across both columns, rendered **four times**, in four different visual dialects.

The hierarchy encodes "browser with devtools attached". The product's promise is the inverse: **"a deterministic engine you can watch."** The redesign must invert the hierarchy, not decorate it.

### 1.2 Findings

Severity: **P0** = blocks comprehension of the core mechanic · **P1** = significant friction or correctness risk · **P2** = polish and depth.

| # | Sev | Finding | Evidence |
| --- | --- | --- | --- |
| 1 | **P0** | The most prominent surface — the tab strip — is a third-party component with its own palette, metrics and typography, patched in `index.css` via `.chrome-tabs` overrides. The product's identity is defined by a dependency. | `TabStrip.tsx` imports `@sinm/react-chrome-tabs`; `index.css` overrides `.chrome-tabs .chrome-tab .chrome-tab-title { font-size: 11px; }`. |
| 2 | **P0** | **MRU is a caption.** The queue exists as one truncated text line under the tab strip (`MRU Tab 1 › Tab 2`) and as a numbered list three tabs deep in the inspector. The defining mechanic of the entire project is visually subordinate to decorative chrome. | `TabStrip.tsx` `mruOrder.map(tabLabel).join(' › ')`; `StatePanel.tsx` "MRU order" `<ol>`. |
| 3 | **P0** | **The DLL chain is rendered three times**, in three type scales and three interaction models: pills in `PageView`, a `head → … → tail` flow in `StatePanel`, and a per-tab text summary in "Independence across tabs". | `PageView.tsx` "History chain"; `StatePanel.tsx` "chain", "Independence across tabs". |
| 4 | **P0** | **Consistency is reported in four places**: header pill, inspector tab label, `ConsistencyPanel` badge, and the status footer `x/6 checks`. Four sources of the same truth mean four chances to disagree on screen. | `App.tsx` header pill; `InspectorPanel.tsx` tab label; `ConsistencyPanel.tsx` `n/n passing`; `BrowserShell.tsx` `${passed}/${total} checks`. |
| 5 | **P0** | The invariant report is **recomputed twice on every render** — once in `App` via `useMemo`, once inside `InspectorPanel` via its own `useMemo` — with the same call and the same inputs. | `App.tsx` and `InspectorPanel.tsx` both call `runConsistencyChecks(...)` on the same `state`. |
| 6 | **P1** | The inspector opens on **`log`**, so 6/6 — the differentiator — is one click away and often below the fold. | `InspectorPanel.tsx` `useState<InspectorTab>('log')`. |
| 7 | **P1** | **Legibility failure in the core data.** Node indices, MRU ranks, log cells and timestamps sit at 9–11px in `slate-500`/`slate-600` on `#0b0e14`. `#64748b` on `#0b0e14` is roughly 4.0:1 — below the 4.5:1 threshold for small text — and 9px is below any practical minimum. | `ActionLogPanel.tsx` header `text-[9px]`; `StatePanel.tsx` `text-[9px]`/`text-[10px]`; `PageView.tsx` `text-[9px]`. |
| 8 | **P1** | **Reload is mislabelled behaviour.** The toolbar's Reload dispatches `VISIT currentUrl`. `VISIT` always appends a node, so Reload duplicates the chain and the log says "Visited". `ActionType` even has `RELOAD`, but `EngineAction` has no such member. | `BrowserShell.tsx` `onReload={() => onDispatch({ type: 'VISIT', url: currentUrl })}`; `browserEngine.ts` `visitAction` always creates `node_${state.nextIds.node}`; `contract.ts` action union. |
| 9 | **P1** | **Three competing status ribbons** with three tones for one idea: header pill (emerald/rose), shell error banner (rose), shell footer (emerald dot + message + count). | `App.tsx`, `BrowserShell.tsx` banner, `BrowserShell.tsx` footer. |
| 10 | **P1** | The **cycle mode toggle is local component state** inside `NavigationBar`, invisible from the MRU queue and the chain, so the user cannot tell which order the chevrons will use once focus moves away. | `NavigationBar.tsx` `const [mode, setMode] = useState<CycleMode>('LINEAR')`. |
| 11 | **P1** | **The chain and the MRU queue never coexist below `xl`.** The two-column split is `xl:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]`; on a 1280–1440 laptop or any narrower window the inspector stacks under the shell and the comparison is lost. | `App.tsx` grid classes. |
| 12 | **P1** | **No keyboard model.** No global shortcuts for Back, Forward, cycle, new tab, close, or focus-address. A browser simulation without `Ctrl/Cmd+Tab`-class cycling cannot demonstrate its own headline feature at speed. | No `keydown` listener anywhere in `src/components` or `App.tsx`. |
| 13 | **P1** | **Two implementations of chain walking.** The UI's `PageView` and `StatePanel` use legacy `historyChain()` from `engine/engine.ts`, while the new engine exports `readHistoryChain()` (cycle-guarded). The UI reads a parallel implementation of the same concept. | `PageView.tsx` / `StatePanel.tsx` import `historyChain`; `browserEngine.ts` exports `readHistoryChain`. |
| 14 | **P2** | **Fault injection is framed as dev tooling**, buried under the Consistency tab as "Demo fault injection", though it is the best interactive proof the product has. | `ConsistencyPanel.tsx` footer block. |
| 15 | **P2** | **Determinism is hidden where it is proven.** The log is newest-first and capped at 150, so the `seq 1…n` monotonicity proof is the first thing cut off. | `ActionLogPanel.tsx` `slice(-150).reverse()`. |
| 16 | **P2** | **Motion communicates nothing.** A single 160ms `bhtce-fade` for every panel; the causal moments — node appended, forward nodes deleted, MRU promotion — are the only untouched transitions. | `index.css` `@keyframes bhtce-fade`. |
| 17 | **P2** | **No empty, onboarding or failure states.** First run shows `about:newtab` with the copy "Ready — every action runs the consistency engine" and no explanation of 1-based script indices, MRU vs linear, or why `about:newtab` exists. A failed hydration silently resets the session. | `App.tsx` `hydrate()` catch → `createInitialState()`; `BatchConsole.tsx` helper line at 9px. |
| 18 | **P2** | **No shareable scenario.** Everything is client-local, so a reviewer cannot link to the exact "inject fault → 5/6 → repair → 6/6" moment. | No URL/hash handling anywhere. |

### 1.3 Keep — do not redesign away

- The pure engine and its public API. The UI must remain a *view* of `dispatchEngineAction`.
- Invariant **IDs** and their exact labels; they are the product's vocabulary.
- Clause-level honesty in the engine messages ("Already at start of history", "1 forward entry removed", "Not applicable after BACK").
- Existing `aria-label`/`title` strings on `NavigationBar` (its test depends on them).
- The single-file status message with a status dot: it is the right idea, just repeated three times.
- The visible `about:newtab` state, the 1-based script indexing, and the fault lab.

---

