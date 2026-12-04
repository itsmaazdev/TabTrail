import type { BrowserEngineState } from '../engine';
import type { InvariantId } from '../types/engine';
import { createInitialState, dispatchEngineAction, runCommandScript } from '../engine';

export type PresetId = 'forward-truncation' | 'mru-vs-linear' | 'invariant-stress' | 'guided-demo';
export type StudioInspectorTab = 'log' | 'consistency' | 'state' | 'batch';
export type PresetBadgeTone = 'pass' | 'info' | 'fault';

export interface BentoFeature {
  id: string;
  eyebrow: string;
  title: string;
  summary: string;
  meta: string;
}

export interface GuidedPreset {
  id: Exclude<PresetId, 'guided-demo'>;
  title: string;
  badge: string;
  badgeTone: PresetBadgeTone;
  description: string;
  commandsPreview: string[];
  inspectorTab: StudioInspectorTab;
}

export interface InvariantSpec {
  id: InvariantId;
  title: string;
  rule: string;
}

export const REPO_LINKS = {
  repo: 'https://github.com/itsmaazdev/TabTrail',
  reducer: 'https://github.com/itsmaazdev/TabTrail/blob/main/src/engine/browserEngine.ts',
  invariants: 'https://github.com/itsmaazdev/TabTrail/blob/main/src/engine/invariants.ts',
  vitestSuite: 'https://github.com/itsmaazdev/TabTrail/blob/main/src/engine/browserEngine.test.ts',
} as const;

export const LANDING_NAV = {
  brand: 'BHTCE',
  brandSub: 'Browser History & Tab Cycle Engine',
  links: [
    { label: 'Preview', href: '#preview' },
    { label: 'Architecture', href: '#features' },
    { label: 'Presets', href: '#presets' },
  ],
  cta: 'Launch Engine',
} as const;

export const LANDING_HERO = {
  eyebrow: 'BROWSER HISTORY & TAB CYCLE ENGINE',
  headline: 'See how browser history and MRU tab switching actually work.',
  subtext:
    'A pure state engine modeling per-tab doubly linked lists, live MRU queues, and six automated invariants checked after every action.',
  primaryCta: 'Launch Engine',
  secondaryCta: 'Run Guided Demo',
} as const;

export const BENTO_FEATURES: BentoFeature[] = [
  {
    id: 'dll-history',
    eyebrow: '01 · DATA STRUCTURE',
    title: 'Deterministic Per-Tab History',
    summary:
      'Each tab owns a normalized node map with head, tail, and current cursors. Back and Forward move in O(1); visiting after Back prunes stale forward nodes cleanly.',
    meta: 'head.prevId = null · tail.nextId = null',
  },
  {
    id: 'cycle-orders',
    eyebrow: '02 · TAB CYCLING',
    title: 'Linear vs. MRU Tab Cycling',
    summary:
      'Switch between strip-order traversal and a live Most-Recently-Used queue where every activation promotes the active tab to rank #1.',
    meta: 'LINEAR strip · MRU stack',
  },
  {
    id: 'invariant-checks',
    eyebrow: '03 · VERIFICATION',
    title: 'Automatic 6/6 Invariant Verification',
    summary:
      'Every OK, BLOCKED, and ERROR transition appends a monotonic ActionRecord and verifies six structural invariants — including deliberate fault injection and repair.',
    meta: '6 invariants · seq 1…n audit log',
  },
];

export const GUIDED_PRESETS: GuidedPreset[] = [
  {
    id: 'forward-truncation',
    title: 'Forward Branch Truncation',
    badge: 'DLL · 2 nodes pruned',
    badgeTone: 'pass',
    description:
      'Visits three pages, steps back twice to the root branch, then visits Wikipedia so stale forward nodes are deterministically deleted.',
    commandsPreview: [
      'VISIT github.com',
      'VISIT docs.python.org',
      'VISIT leetcode.com',
      'BACK × 2 → VISIT wikipedia.org',
    ],
    inspectorTab: 'state',
  },
  {
    id: 'mru-vs-linear',
    title: 'MRU vs. Linear Race',
    badge: '3 tabs · order divergence',
    badgeTone: 'info',
    description:
      'Opens three tabs, switches back to Tab 1, and cycles with MRU mode so the MRU queue diverges from the fixed strip order.',
    commandsPreview: [
      'VISIT react.dev',
      'NEW_TAB github.com',
      'NEW_TAB arxiv.org',
      'SWITCH 1 → CYCLE_NEXT MRU',
    ],
    inspectorTab: 'state',
  },
  {
    id: 'invariant-stress',
    title: 'Invariant Stress Test',
    badge: '5/6 · fault active',
    badgeTone: 'fault',
    description:
      'Builds a multi-tab history and injects an orphan node fault so you can inspect the failing invariant and test one-click state repair.',
    commandsPreview: [
      'VISIT google.com',
      'VISIT youtube.com',
      'NEW_TAB wikipedia.org',
      'INJECT_FAULT ORPHAN_NODE',
    ],
    inspectorTab: 'consistency',
  },
];

export const ENGINEERING_PROOF = {
  eyebrow: 'ENGINEERING PROOF',
  whyTitle: 'Why deterministic state?',
  whyBody:
    'Real browsers rely on two fragile guarantees every time you browse: Ctrl+Tab must keep a true Most-Recently-Used order across tab switches, and navigating from an earlier page must truncate unreachable forward history without dangling pointers. Modeling every transition as a pure reducer lets us verify those six structural guarantees after each action and test fault recovery in Vitest.',
  invariantsTitle: '6 Automated Invariants',
  vitestLabel: 'Inspect Vitest Suite (browserEngine.test.ts)',
  reducerLabel: 'Inspect Reducer (browserEngine.ts)',
  invariants: [
    {
      id: 'INV_ACTIVE_TAB_EXISTS',
      title: 'Active tab exists',
      rule: 'tabs.length >= 1 and activeTabId resolves to an open tab',
    },
    {
      id: 'INV_UNIQUE_TAB_IDS',
      title: 'Unique tab IDs & MRU sync',
      rule: 'tab IDs are unique and mruOrder is an exact permutation of tabs',
    },
    {
      id: 'INV_POINTER_VALIDITY',
      title: 'Head / tail / current pointers',
      rule: 'headId, tailId, currentId exist in nodes; head.prevId = null and tail.nextId = null',
    },
    {
      id: 'INV_DLL_SYMMETRY',
      title: 'Doubly linked list symmetry',
      rule: 'chain from head is acyclic with symmetric prevId/nextId links and zero orphan nodes',
    },
    {
      id: 'INV_FORWARD_TRUNCATION',
      title: 'Forward history truncation',
      rule: 'after a successful VISIT, currentId === tailId and current.nextId === null',
    },
    {
      id: 'INV_ACTION_LOG_MONOTONIC',
      title: 'Action log monotonic',
      rule: 'every OK, BLOCKED, and ERROR transition increments actionLog[i].seq === i + 1',
    },
  ] satisfies InvariantSpec[],
} as const;

export const LANDING_FOOTER = {
  summary: 'Built as a deterministic state engine with pure reducer transitions and automated invariant checks.',
  stack: 'React · TypeScript · Tailwind CSS · Vitest',
} as const;

export interface PresetLaunchResult {
  state: BrowserEngineState;
  inspectorTab: StudioInspectorTab;
  label: string;
}

export function buildPresetState(presetId: PresetId): PresetLaunchResult {
  const initial = createInitialState();

  switch (presetId) {
    case 'forward-truncation': {
      const outcome = runCommandScript(
        initial,
        [
          'VISIT github.com',
          'VISIT docs.python.org',
          'VISIT leetcode.com',
          'BACK',
          'BACK',
          'VISIT wikipedia.org',
        ].join('\n'),
      );
      return {
        state: outcome.state,
        inspectorTab: 'state',
        label: 'Forward Branch Truncation — 2 forward nodes pruned on branch visit.',
      };
    }

    case 'mru-vs-linear': {
      const outcome = runCommandScript(
        initial,
        [
          'VISIT react.dev',
          'NEW_TAB github.com',
          'NEW_TAB arxiv.org',
          'SWITCH 1',
          'CYCLE_NEXT MRU',
        ].join('\n'),
      );
      return {
        state: outcome.state,
        inspectorTab: 'state',
        label: 'MRU vs. Linear Race — 3 tabs open with diverged MRU and Linear queues.',
      };
    }

    case 'invariant-stress': {
      const outcome = runCommandScript(
        initial,
        [
          'VISIT google.com',
          'VISIT youtube.com',
          'NEW_TAB wikipedia.org',
          'BACK',
        ].join('\n'),
      );
      const faulted = dispatchEngineAction(outcome.state, {
        type: 'INJECT_FAULT',
        fault: 'ORPHAN_NODE',
      });
      return {
        state: faulted.state,
        inspectorTab: 'consistency',
        label: 'Invariant Stress Test — ORPHAN_NODE fault injected (5/6). Click Repair state to recover.',
      };
    }

    case 'guided-demo': {
      const outcome = runCommandScript(
        initial,
        [
          'VISIT google.com',
          'VISIT youtube.com',
          'VISIT github.com',
          'BACK',
          'VISIT wikipedia.org',
          'NEW_TAB docs.python.org',
          'SWITCH 1',
        ].join('\n'),
      );
      return {
        state: outcome.state,
        inspectorTab: 'state',
        label: 'Guided Demo — 2 tabs active with live DLL chain and MRU ranking.',
      };
    }
  }
}
