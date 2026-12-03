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

## 2. Design system — "Filament"

Identity: a dark instrument panel with a **violet filament** for structure, a **teal cursor** for the present, and an **amber ghost** for discarded forward history. Green/rose are reserved for invariants only. No slate. No sky-blue. No emerald chrome.

### 2.1 Principles

1. **The chain is the hero.** Every layout decision answers "is the chain and the MRU queue easier to read?"
2. **One truth, one place.** Each engine fact is rendered exactly once, at its highest-value location.
3. **Structure is violet, state is teal, deletion is amber.** Colour carries meaning, never decoration.
4. **Hairlines, not boxes.** Separate with 1px lines and surface steps; reserve shadow for overlays.
5. **Motion explains causality, never decorates.** If a transition does not clarify what the engine did, delete it.
6. **Data type is never below 12px, and never below 4.5:1.**

### 2.2 Colour tokens

Declared once in `src/index.css` under Tailwind v4 `@theme`, consumed as utilities (`bg-surface-1`, `text-ink-2`, `border-line`).

| Token | Hex / value | Role |
| --- | --- | --- |
| `--color-canvas` | `#06060A` | App background (violet-black, not slate). |
| `--color-well` | `#040407` | Recessed areas: chain canvas, log body. |
| `--color-surface-1` | `#0B0B12` | Panels. |
| `--color-surface-2` | `#111119` | Cards, node chips, MRU rows. |
| `--color-surface-3` | `#181822` | Active row, popover, hovered card. |
| `--color-line` | `#22222E` | Hairline dividers, 1px. |
| `--color-line-strong` | `#35354C` | Focused field, selected card edge. |
| `--color-ink-1` | `#F5F5FA` | Primary text. |
| `--color-ink-2` | `#B9B9CC` | Secondary text (≥ 7:1 on canvas). |
| `--color-ink-3` | `#8C8CA1` | Labels, timestamps (≥ 4.5:1; **never** for 12px+ informational text below this). |
| `--color-ink-4` | `#5E5E74` | Decorative only: disabled glyphs, hairline captions. Never sole carrier of meaning. |
| `--color-filament` | `#9A8CFF` | Identity, structure, links, `prev`/`next` edges, active tab rail. |
| `--color-filament-deep` | `#7C6BFF` | Pressed filament, selected control. |
| `--color-filament-quiet` | `rgba(154,140,255,0.12)` | Tinted fills, 1px edge glow, selection wash. |
| `--color-cursor` | `#58E3CB` | Current node, current cursor, "now" indicator. |
| `--color-cursor-quiet` | `rgba(88,227,203,0.14)` | Current node fill. |
| `--color-ghost` | `#E9B45F` | Forward / truncated history. Dashed edges. |
| `--color-ghost-quiet` | `rgba(233,180,95,0.10)` | Ghost node fill, "−n fwd" chip. |
| `--color-pass` | `#45D99B` | Invariant passed, OK status. |
| `--color-fail` | `#FF6B81` | Invariant failed, ERROR status, violations. |
| `--color-warn` | `#FFC76B` | BLOCKED status, N/A invariant, caution. |
| `--color-focus` | `#9A8CFF` | Focus ring, 2px, offset 2px. |

**Contrast rules.** `ink-1` on `surface-1` ≥ 12:1; `ink-2` ≥ 7:1; `ink-3` ≥ 4.5:1. Verify each pair with a contrast checker during Pass 1 and record the measured values in the PR description. Status must never rely on colour alone: pair with icon + text (`✓ 6/6`, `✕ 5/6`, `◦ N/A`).

**Banned after Pass 1:** `slate-*`, `sky-*`, `emerald-*`, `rose-*`, `indigo-*`, `violet-*`, `lime-*`, `teal-*` utility classes as product surfaces or text. Use tokens. Map `pass`/`fail`/`warn` only via tokens.

### 2.3 Surfaces and elevation

| Level | Recipe | Use |
| --- | --- | --- |
| **e0 canvas** | `--color-canvas` | Page background. |
| **e1 panel** | `bg-surface-1` + `1px` `line` border + inset top highlight `inset 0 1px 0 rgba(255,255,255,0.04)` | Main panels, rails, inspector. |
| **e2 card** | `bg-surface-2` + `line` border + `0 8px 24px -16px rgba(0,0,0,0.9)` | Chain nodes, MRU rows, invariant rows. |
| **e3 overlay** | `bg-surface-3` + `line-strong` border + `0 20px 48px -24px rgba(0,0,0,0.95)` | Popovers, tooltips, command palette (Pass 3). |
| **e4 modal** | `bg-surface-3` + scrim `rgba(4,4,7,0.72)` | Only if a modal is introduced (none planned). |

No large blurry "glow" shadows, no gradients on cards. Ambient gradients are allowed **once per view**, at ≤ 6% opacity, violet only, and never behind text.

### 2.4 Typography

- **Stack (no dependency):** `Inter, "Inter Tight", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` for UI; `ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace` for ids, URLs, timestamps, sequences.
- **Weights:** 400, 500, 600 only. Never 700+ for headings; never 300.
- **Numerals:** `font-variant-numeric: tabular-nums` on every list, counter and log column.

| Token | Size / line-height / tracking | Use |
| --- | --- | --- |
| `display` | `clamp(2.5rem, 5.2vw, 4rem)` / `1.02` / `-0.035em`, 600 | Landing hero. |
| `h1` | `2rem` / `1.1` / `-0.02em`, 600 | Page title, landing section heads. |
| `h2` | `1.375rem` / `1.25` / `-0.015em`, 600 | Panel titles, workspace zone headings. |
| `h3` | `1.0625rem` / `1.35` / `-0.01em`, 500 | Card titles, MRU row label. |
| `body` | `0.9375rem` (15px) / `1.65` / `0` | Landing paragraphs, inspector prose. |
| `ui` | `0.8125rem` (13px) / `1.45` / `0` | Controls, table cells, node metadata. |
| `micro` | `0.6875rem` (11px) / `1.35` / `0.08em` uppercase, 500 | Section eyebrows, column headers. |
| `mono` | `0.75rem` (12px) / `1.5` / `0`, tabular | `node_7`, `seq 42`, timestamps, URLs. |

**Rules.** No data-bearing text below 12px. Drop the current 9px/10px scale entirely; micro at 11px is reserved for non-informational labels and always paired with a 12px value. Line length 62–72ch for prose. Sentence case everywhere; no all-caps sentences.

### 2.5 Spacing, grid, radius

- **Base unit 4px.** Scale: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96, 120`.
- **Gutters:** 16px at `<768`, 24px at `≥1024`, 32px at `≥1440`.
- **Landing container:** `max-w-[1200px]`; sections `padding-block: 96px` (desktop), 64px (mobile).
- **Workspace:** full-bleed, `max-w-[1680px]`, three zones (see §4). Sidebar 296px, MRU rail 320px, canvas fluid, timeline 132px.
- **Radius:** `sm 6px` (chips, buttons), `md 10px` (fields, cards), `lg 14px` (panels), `full 999px` (pills, dots). No uniform 16px rounding on everything.
- **Hairline:** exactly 1px; never 2px except focus rings.

### 2.6 Motion

| Token | Duration | Easing | Applied to |
| --- | --- | --- | --- |
| `instant` | 90ms | `cubic-bezier(0.3, 0, 0.2, 1)` | Hover, press, focus ring. |
| `fast` | 140ms | `cubic-bezier(0.3, 0, 0.2, 1)` | Chip/status change, field border. |
| `base` | 220ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Panel open, selection, inspector swap. |
| `causal` | 320ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Node append, MRU promotion (FLIP), truncation collapse. |

**Rules.**

- Motion exists only to explain an engine transition: a node appears at the tail (`causal`, 8px slide + fade); forward nodes collapse and leave (`causal` 220ms collapse, 100ms fade, staggered 30ms from the tail backwards); MRU rows reorder with FLIP at `causal`.
- No looping/ambient animation, no parallax, no auto-playing hero animation, no hover-scale on cards, no spring with overshoot > 4%.
- Never animate more than two properties at once, and never animate layout-affecting properties outside the `causal` token.
- `prefers-reduced-motion: reduce` disables transforms and durations (`0.01ms`) and keeps opacity ≤ 140ms; never rely on motion to convey a result — the text always states it too.

---

