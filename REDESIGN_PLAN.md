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

## 3. Landing page — wireframe and copy deck

Purpose: a reviewer, recruiter or judge lands with no context and must understand, in 15 seconds, that this is a **deterministic navigation model with a live MRU queue and six self-checks** — not a browser mockup.

### 3.1 Wireframe (1440, desktop)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◈ BHTCE          Model   Invariants   Engine                 [ Open engine ]  │ 64px nav, hairline
├──────────────────────────────────────────────────────────────────────────────┤
│  eyebrow · BROWSER HISTORY & TAB CYCLE ENGINE                                │
│                                                                              │
│  Every tab has a history.                                                    │
│  Every jump has a reason.          display, 2 lines, 62ch max                 │
│                                                                              │
│  A deterministic model of browser navigation: a doubly linked history        │
│  chain per tab, a live MRU queue, and six invariants verified after          │
│  every single action.                                                        │
│                                                                              │
│  [ Open the engine ]    [ See the model ↓ ]                                   │
│                                                                              │
│  ─────────────────────────────────────────────────────────────────────────   │
│   LIVE CHAIN PREVIEW (static illustration, 1-shot 320ms on first view)        │
│   head ── ▢ Google ── ▢ YouTube ── ▣ GitHub ┄┄ ◌ Wikipedia                  │
│            violet edge           teal current    amber ghost                  │
│   legend: ● head/tail anchors  ▣ current  ┄ forward (deleted on next visit)    │
│                                                                              │
│   ┌ 6 / 6 ┐   ┌ 86 ┐   ┌ seq 1…n ┐   ┌ 3 faults ┐                           │
│   │invariants│  │tests│   │ append-only│  │ each isolated│                      │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Sections and wireframe

| # | Section | Purpose | Height |
| --- | --- | --- | --- |
| 1 | Nav | Anchor links to the three proof sections + primary CTA. | 64px |
| 2 | Hero + live chain preview | The claim, the diagram, the numbers. | 620px |
| 3 | "One chain per tab" | Dual-linked model, head/tail/current. | 420px |
| 4 | "Two cycle orders" | LINEAR vs MRU, with a tab/MRU table. | 520px |
| 5 | "Every action is audited" | seq monotonic + 6/6 after OK, BLOCKED, ERROR. | 420px |
| 6 | "Break it on purpose" | Fault lab: 3 faults → 5/6 → repair → 6/6. | 380px |
| 7 | "The core is pure" | `dispatchEngineAction`, localStorage, tests. | 360px |
| 8 | "Deterministic replay" | `EXAMPLE_SCRIPT` code block + line outcomes. | 380px |
| 9 | Final CTA | "Run the six checks yourself." | 280px |
| 10 | Footer | Stack, test count, source link. | 96px |

### 3.3 Copy deck (verbatim — implement exactly)

**Nav**
- Wordmark: `BHTCE`
- Links: `Model` · `Invariants` · `Engine`
- CTA: `Open engine`

**Hero**
- Eyebrow: `BROWSER HISTORY & TAB CYCLE ENGINE`
- H1: `Every tab has a history. Every jump has a reason.`
- Sub: `A deterministic model of browser navigation: a doubly linked history chain per tab, a live MRU queue, and six invariants verified after every single action.`
- Primary CTA: `Open the engine`
- Secondary CTA: `See the model`
- Chain preview labels: `head` · `Google` · `YouTube` · `GitHub` · `Wikipedia` · `tail`
- Preview legend: `Current page. Forward entries are deleted, not hidden, the moment you visit something new.`

**Proof strip (four stats)**

| Value | Label |
| --- | --- |
| `6 / 6` | `invariants after every action` |
| `86` | `tests across engine and UI` |
| `seq 1…n` | `append-only action log` |
| `3` | `isolated fault modes` |

**Section 3 — One chain per tab**
- Eyebrow: `THE DATA STRUCTURE`
- H2: `A doubly linked list, with three cursors`
- Body: `Each tab owns a normalized node map and three pointers: head, tail and current. Back and Forward move the cursor. They never rewrite the chain, and they never touch another tab.`
- Bullets:
  - `head.prevId and tail.nextId are always null — checked, not assumed.`
  - `Every node is reachable from head — orphans fail INV_DLL_SYMMETRY.`
  - `Switching tabs restores that tab's cursor exactly, down to the visit timestamp.`

**Section 4 — Two cycle orders**
- Eyebrow: `MRU VS LINEAR`
- H2: `Ctrl+Tab is a queue, not a list`
- Body: `Linear walks the tab strip in order. MRU walks the most-recently-used queue, so every activation promotes that tab to the front. The two orders diverge the first time you switch back to an older tab.`
- Table headers: `Step` · `Action` · `MRU order` · `Linear order`
- Rows (exact):
  1. `Start` · `—` · `Tab 1, Tab 2, Tab 3` · `Tab 1, Tab 2, Tab 3`
  2. `Switch to Tab 3` · `SWITCH 3` · `Tab 3, Tab 1, Tab 2` · `Tab 1, Tab 2, Tab 3`
  3. `Cycle next (MRU)` · `CYCLE_NEXT MRU` · `Tab 1, Tab 3, Tab 2` · `Tab 1, Tab 2, Tab 3`
  4. `Cycle previous (LINEAR)` · `CYCLE_PREV LINEAR` · `Tab 1, Tab 3, Tab 2` · `Tab 2, Tab 3, Tab 1` — *replace with the true engine result if it differs; the doc's rule is accuracy over a tidy table.*
- Footnote: `CYCLE_NEXT MRU moves one step older. CYCLE_PREV MRU jumps to the least recently used tab. Cycling with one tab open is BLOCKED, and the log says so.`

**Section 5 — Every action is audited**
- Eyebrow: `THE INVARIANTS`
- H2: `Six checks. Three outcomes. No exceptions.`
- Body: `The log records every action with a strictly increasing seq — success, blocked or failed. The six invariants then run again, and 6/6 is the only green state.`
- Invariant rows (use the real labels): `Active tab exists` · `Unique tab IDs & MRU sync` · `Head / tail / current pointers` · `Doubly linked list symmetry` · `Forward history truncation` · `Action log monotonic`
- Outcome chips: `OK` · `BLOCKED` · `ERROR`

**Section 6 — Break it on purpose**
- Eyebrow: `THE FAULT LAB`
- H2: `Prove the checker actually checks`
- Body: `Inject a fault and exactly one invariant goes red. Repair rebuilds the pointers, drops orphans and returns a single acyclic head → tail list.`
- Fault labels: `Orphan node` · `Broken prev link` · `Invalid active tab`
- Repair CTA: `Repair state`

**Section 7 — The core is pure**
- Eyebrow: `THE ENGINE`
- H2: `dispatchEngineAction(state, action)`
- Body: `A value in, a value out. No framework in the core, no hidden state in the components. localStorage stores the snapshot and validates it on load, falling back to a clean session rather than a corrupt one.`

**Section 8 — Deterministic replay**
- Eyebrow: `SCRIPTS`
- H2: `One command per line, replayed exactly`
- Body: `A script executes line by line against rolling state. A bad line reports SYNTAX_ERROR and the rest still runs, so one typo never hides the remaining results.`
- Code block:

```text
# Deterministic replay — one command per line
VISIT google.com
VISIT youtube.com
VISIT github.com
BACK
VISIT wikipedia.org
NEW_TAB python.org
SWITCH 1
BACK
```

**Section 9 — Final CTA**
- H2: `Run the six checks yourself.`
- Body: `Open the engine, inject a fault, watch one invariant fail, repair it, and watch all six pass again.`
- CTA: `Open the engine`

**Footer**
- Line 1: `Built as a deterministic state engine, not a browser skin.`
- Line 2: `React · TypeScript · Tailwind · Vitest — 86 tests passing.`

### 3.4 Landing constraints

- **Static page.** It does not dispatch engine actions, does not read `localStorage`, and has no interactive demo in Pass 1. The chain preview is a hand-built illustration driven by design tokens.
- **Routing without a dependency.** Hash routes: `#/` (landing) and `#/engine` (workspace). Default `#/` on first load; both CTAs set `location.hash = '#/engine'`. A ~25-line `useHashRoute` hook owns this; no router library.
- **Copy lives in `src/content/landing.ts`.** One module, typed, so Pass 2 and 3 never edit strings inside JSX.
- **Responsive:** single column below 900px; the hero diagram becomes a vertical chain; the MRU table becomes stacked definition rows; CTA full-width.
- **Accessibility:** one `h1`, ordered headings, decorative diagram marked `aria-hidden` with a text description beneath, 4.5:1 minimum on every text pair, 200% zoom without clipping.
- **`index.html`:** title `BHTCE — Browser History & Tab Cycle Engine`, description already accurate; add `theme-color` `#06060A`.

---

## 4. Workspace — the chain and the MRU queue as the centrepiece

### 4.1 Target composition (1440 × 900)

```text
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ◈ BHTCE / Workspace      [ 6/6 invariants ✓ ]   report 0.8ms   [ Reset session ]     │ 56px
├───────────────┬───────────────────────────────────────────────────┬──────────────────┤
│ TABS   3      │  ← → ⟳   [ github.com                ] Visit      │  MRU QUEUE       │
│               │  ○ Linear ● MRU      ‹ tab    tab ›               │                  │
│ ▸ Tab 1       ├───────────────────────────────────────────────────┤  1  Tab 3  ● now │
│   3 nodes     │  DOUBLY LINKED CHAIN · Tab 1                       │  2  Tab 1        │
│   current     │                                                   │  3  Tab 2        │
│   YouTube     │  head ─◉─ Google ═══╗                            │                  │
│               │                      ╚═▶ YouTube ▣ ← current       │  promotion       │
│   Tab 2       │                          ┄┄┄▶ Wikipedia ◌ ghost    │  ●·········▸     │
│   1 node      │  tail ──────────────────────────────────────┘     │  switch → top    │
│   current     │                                                   │──────────────────│
│   Python Docs │  2 back · 1 forward · 3 entries · 12:44:03.118      │  INVARIANTS 6/6  │
│               ├───────────────────────────────────────────────────┤  ✓ active tab    │
│   Tab 3       │  NODE INSPECTOR — node_7 · Wikipedia              │  ✓ unique ids    │
│   2 nodes     │  url https://wikipedia.org   visited 12:44:03.118  │  ✓ pointers      │
│   current     │  prev node_2 · YouTube      next null (tail)       │  ✓ symmetry      │
│   GitHub      │                                                   │  ✓ truncation    │
│               │                                                   │  ✓ log monotonic │
│ [+ New tab]   │                                                   │  ○ N/A · after BACK│
├───────────────┴───────────────────────────────────────────────────┴──────────────────┤
│ ACTION TIMELINE · seq 38–44 · newest right · OK ● BLOCKED ● ERROR ●  [ filter ]       │ 132px
│ ▢ 38 VISIT  ▢ 39 BACK  ▢ 40 VISIT  ▢ 41 CYCLE  ▢ 42 SWITCH  ▢ 43 INJECT  ▢ 44 REPAIR  │
│ selected: 43 · INJECT_FAULT ORPHAN_NODE · 5/6 · INV_DLL_SYMMETRY failed               │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Zones and responsibilities

| Zone | Width | Owns | Must not |
| --- | --- | --- | --- |
| **Tab rail** (left) | 296px | Tab list, each with its own mini-chain (current node + depth), active state, close, open. | Re-render the main chain; duplicate MRU ranks. |
| **Canvas** (centre) | fluid, min 640px | Address/toolbar, **chain spine**, node metrics, selected-node inspector. | Show MRU list or invariant rows. |
| **MRU rail** (right) | 320px | MRU queue with ranks, promotion hint, and the six invariant rows beneath. | Render node URLs at 9px; recompute anything. |
| **Timeline** (bottom) | full, 132px | Sequenced action ticks, status, and the selected record detail. | Become a second action-log table. |

### 4.3 Chain spine specification

- Horizontal list built from `readHistoryChain(activeTab.history)` — the new engine's cycle-guarded reader, not the legacy `historyChain`.
- Node card: 168×44px, `surface-2`, `line` border, `md` radius. Content: node index (`01`, mono 12px, `ink-3`), title (`ui`, 13px, `ink-1`), host (`mono`, 12px, `ink-3`) on a second line if space allows.
- **Current node:** `cursor` border, `cursor-quiet` fill, 2px caret bar under the card, label `now` in `cursor`, `aria-current="true"`.
- **Forward nodes:** dashed `ghost` border, 40% content opacity, label `fwd`, plus `−n fwd` chip near the cut point.
- **Edges:** 1px `filament` line with a `›` glyph; `prev`/`next` are expressed by drawing both arrow directions on hover (`‹ ›` underlay), never by two separate diagrams.
- **head / tail anchors:** `micro` caps labels outside the ends, with tooltips `head.prevId = null` / `tail.nextId = null`.
- **Overflow:** horizontal scroll with edge fades; never wrap nodes onto a second row (wrapping destroys list semantics).
- **Interactions:** click selects a node into the Node Inspector (read-only; this does **not** dispatch `VISIT`); hover reveals full URL and timestamp in a 320px popover; keyboard `←/→` moves inspection between nodes.
- **After `VISIT` with truncation:** ghosts collapse toward the current node (220ms), then the new node slides in from the right (320ms), stagger 30ms.
- **After a fault:** the affected card gets a `fail` 1px dashed edge and a text label naming the invariant; the page is never allowed to render an impossible chain silently.
- **Empty state:** `This tab is empty — history starts at head = tail = current = null.` with a `Visit a page` action.

### 4.4 MRU queue specification

- Vertical ordered list from `state.mruOrder`, rank `#1` at top, each row 40px, `surface-2` card.
- Row: rank (mono, `ink-3`), `Tab 3` title (`ui`, `ink-1`), current-page title (`ui`, `ink-3`), `now` chip on the active row (`cursor`).
- **Promotion affordance:** a dotted `cursor` arrow labelled `switch → move to #1` between the active row's current rank and the top, rendered only when the active tab is not rank 1. This is the single most valuable piece of UI in the product: it makes MRU behaviour predictable *before* the action.
- **FLIP reorder** on every activation/cycle at `causal`; the row that reached the top flashes a 90ms `cursor-quiet` wash.
- **Linear vs MRU toggle** moves out of `NavigationBar`'s local state and becomes a persisted preference displayed directly above the MRU rail, owned by `App` (stored with the session snapshot, not in `localStorage` keys outside the existing envelope — keep it in React state for Pass 2).
- Footer note, exact copy: `CYCLE_NEXT MRU moves one step older. CYCLE_PREV MRU jumps to the least recently used tab.`
- Below it, the six invariant rows: exact engine labels, `✓`/`✕`/`◦` + text, `durationMs` from `state.lastReport`, and the source line `Checked after seq 44 (REPAIR_STATE)`. `N/A` is stated with its reason (`Forward truncation is checked after VISIT only`).

### 4.5 Timeline and audit

- Ticks for each recent `ActionRecord`, oldest left, newest right, width 18px, gap 4px, seq label on hover and every 4th tick.
- Status: passed `pass`, blocked `warn`, error `fail`, each with an icon and the status name in the selected detail line; never colour alone.
- Click selects a record: the detail line under the ticks shows `seq`, action, tab, status, message, `n/6`, and failed invariant ids. It also highlights the tab in the rail. **No time travel** in Pass 2 — do not claim historical state reconstruction.
- The timeline is the only place the log is rendered. The old 150-row, 7-column table is removed; `seq` monotonicity is now visible as an uninterrupted sequence.
- Above the ticks, exact copy: `seq 1…44 · append-only · newest right`. A `jump to first` link scrolls to seq 1, which restores access to the proof that the current old UI truncates.

### 4.6 Status model (one truth per fact)

| Fact | Single home |
| --- | --- |
| Current invariant result | Invariant rows (MRU rail) |
| Result headline | One `6/6 ✓` chip in the top bar |
| Last action message | Timeline detail line |
| Last action status | Timeline tick + detail line |
| Report duration | Invariant rows header |
| Blocked/error explanation | Timeline detail line only; the shell error banner is removed |

### 4.7 Interaction and keyboard model

| Key | Action |
| --- | --- |
| `Alt+←` / `Alt+→` | `BACK` / `FORWARD` |
| `Ctrl/Cmd+Alt+←` / `→` | `CYCLE_TAB` PREV / NEXT, `MRU` |
| `Ctrl/Cmd+Alt+Shift+←` / `→` | `CYCLE_TAB` PREV / NEXT, `LINEAR` |
| `Ctrl/Cmd+Shift+T` | `OPEN_TAB` |
| `Ctrl/Cmd+W` | `CLOSE_TAB` (intercepted; never closes the app tab) |
| `Ctrl/Cmd+L` | Focus address bar |
| `Enter` in address | `VISIT` |
| `←` / `→` on a focused chain node | Move inspection in the Node Inspector |
| `Escape` | Clear selection / close drawer |

Focus rules: never steal focus after a dispatch; announce the resulting record in a single `aria-live="polite"` region with text (`Visited Wikipedia — 6/6 invariants`); chain and MRU are lists (`role="list"`/`"listitem"`), current node carries `aria-current`.

### 4.8 Migration map

| Current | Becomes |
| --- | --- |
| `TabStrip` (chrome-tabs) | Tab rail with mini-chains; dependency removed from the render path. |
| `NavigationBar` | Canvas toolbar. File path, props and every `aria-label`/`title` **unchanged** so its test still passes; only styling and layout change. |
| `PageView` | Deleted from the render path; its metrics become the chain header and Node Inspector. |
| `ActionLogPanel` | Timeline (see §4.5). |
| `ConsistencyPanel` invariant list | Invariant rows in the MRU rail. Fault lab moves to a `Lab` drawer, labelled as the product's proof, not devtools. |
| `StatePanel` | Deleted: its chain duplicate, MRU duplicate and counters are either promoted (MRU, chain) or demoted to the `Raw state` drawer. |
| `BatchConsole` | Bottom-right `Replay` drawer with the same script textarea and per-line outcomes. |
| `InspectorPanel` tab switcher | Removed; no competing instrument. |
| `BrowserShell` footer | Removed; timeline detail line owns the message. |
| `App` header pill | One `6/6` chip in the top bar, driven by the single computed report. |

### 4.9 Responsive behaviour

- `≥1440`: three zones + timeline as drawn.
- `1024–1439`: tab rail collapses to a 64px icon rail (tab number, status dot); MRU rail stays (it is the point).
- `768–1023`: canvas + MRU rail only; tab rail and timeline become drawers opened from the top bar.
- `<768`: single column — canvas, then MRU queue, then invariants; timeline is a horizontally scrollable strip. Chain always remains the first thing on screen.

---

