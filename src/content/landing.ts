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
  brand: 'TabTrail',
  brandSub: 'BHTCE',
  brandTitle: 'Browser History & Tab Cycle Engine',
  links: [
    { label: 'Preview', href: '#preview' },
    { label: 'Architecture', href: '#features' },
    { label: 'Presets', href: '#presets' },
    { label: 'Invariants', href: '#invariants' },
    { label: 'Download', href: '#download' },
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
  portfolioLabel: 'maazkhan.pp.ua',
  portfolioUrl: 'https://maazkhan.pp.ua',
  email: 'maazkhanofficial9@gmail.com',
} as const;

export const PROBLEM_COMPARISON = {
  eyebrow: 'THE PROBLEM',
  headline: 'Browser state breaks when history and tab order drift out of sync.',
  mutableTitle: 'Typical Mutable UI',
  mutablePoints: [
    'Visiting a page after Back leaves stale forward pointers behind if array slices or links aren’t pruned atomically.',
    'Linear tab arrays fail to track dynamic Ctrl+Tab Most-Recently-Used activation order across switches.',
    'Silent mutations obscure orphan nodes, broken prevId/nextId links, and dangling activeTabId references.',
  ],
  tabtrailTitle: 'With TabTrail',
  tabtrailPoints: [
    'Every tab owns an isolated normalized node map with explicit headId, tailId, and currentId cursors.',
    'Switching or cycling tabs updates mruOrder deterministically while preserving spatial strip order.',
    'Every OK, BLOCKED, and ERROR transition appends a monotonic ActionRecord and verifies 6 invariants.',
  ],
  failureTags: [
    'Dangling pointers',
    'Orphan nodes',
    'Stale forward stack',
    'Broken Ctrl+Tab',
  ],
  verifiedPill: 'TabTrail Pure Reducer · 6/6 Verified',
} as const;

export interface ArchitectureDetail {
  id: string;
  step: string;
  shortLabel: string;
  bullets: string[];
}

export const ARCHITECTURE_DETAILS: Record<string, ArchitectureDetail> = {
  'dll-history': {
    id: 'dll-history',
    step: '01',
    shortLabel: 'Data Structure',
    bullets: [
      'O(1) Back and Forward cursor jumps via prevId and nextId node references.',
      'Atomic forward-branch pruning removes unreachable nodes when visiting after Back.',
      'Strict null boundary guarantees: head.prevId === null and tail.nextId === null.',
    ],
  },
  'cycle-orders': {
    id: 'cycle-orders',
    step: '02',
    shortLabel: 'Tab Cycling',
    bullets: [
      'Linear mode traverses tabs predictably by visual strip index with wrap-around.',
      'MRU mode maintains a live activation queue, promoting the active tab to rank #1.',
      'Unique tab ID permutation check ensures mruOrder and tabs never drift apart.',
    ],
  },
  'invariant-checks': {
    id: 'invariant-checks',
    step: '03',
    shortLabel: 'Verification',
    bullets: [
      'All 6 structural invariants execute synchronously inside complete() on every dispatch.',
      'Blocked and malformed actions never mutate tabs yet still emit monotonic seq logs.',
      'Deliberate fault injection (ORPHAN_NODE, BROKEN_PREV_LINK) proves live detection & repair.',
    ],
  },
};

export interface EngineeringFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const ENGINEERING_FAQ: EngineeringFaqItem[] = [
  {
    id: 'dll-model',
    question: 'Why model history as a doubly-linked list?',
    answer:
      'A doubly-linked node map gives each tab O(1) Back and Forward pointer jumps without shifting arrays, makes forward-branch truncation explicit when branching from a past node, and lets the invariant checker verify symmetry (prevId/nextId) and orphan freedom directly.',
  },
  {
    id: 'mru-vs-linear',
    question: 'How does MRU differ from linear strip cycling?',
    answer:
      'Linear cycling walks tabs strictly left-to-right along the visible tab strip regardless of usage. MRU cycling models real Ctrl+Tab behavior: every tab activation promotes that tab to rank #1 in mruOrder, so cycling steps back through your most recently used tabs.',
  },
  {
    id: 'fault-repair',
    question: 'What happens on fault injection and one-click repair?',
    answer:
      'Fault injection intentionally introduces controlled structural defects—such as an orphan history node, broken prevId pointer, or invalid activeTabId—causing runConsistencyChecks() to drop from 6/6 to 5/6 with exact diagnostics. Clicking Repair State executes REPAIR_STATE to prune unreachable nodes, relink pointers, and restore 6/6 health.',
  },
  {
    id: 'vitest-verification',
    question: 'How does Vitest verify every transition?',
    answer:
      'Because browserEngine.ts is a pure reducer with zero UI side effects, Vitest exercises 97 deterministic assertions across initial bootstrap, URL normalization, forward truncation, MRU divergence, command scripts, fault injection/repair, and live React landing/studio interactions.',
  },
];

export interface OsDownloadOption {
  id: 'macos' | 'windows' | 'linux';
  name: string;
  badge: string;
  summary: string;
  offlineLabel: string;
  offlineHref: string;
  offlineFilename: string;
  archiveLabel: string;
  archiveHref: string;
  pwaHint: string;
  cliCommand: string;
}

export const DOWNLOAD_SECTION = {
  eyebrow: 'DOWNLOAD & INSTALL',
  headline: 'Run TabTrail natively on macOS, Windows, or Linux.',
  subtext:
    'Install straight from your browser as a standalone desktop app (PWA), download the zero-dependency offline HTML bundle, or grab the source archive.',
} as const;

export const OS_DOWNLOADS: OsDownloadOption[] = [
  {
    id: 'macos',
    name: 'macOS',
    badge: 'Apple Silicon & Intel',
    summary:
      'Open the portable offline app directly in Safari or Chrome, or add TabTrail straight to your macOS Dock as a standalone desktop app.',
    offlineLabel: 'Download Offline App (.html)',
    offlineHref: '/TabTrail-offline.html',
    offlineFilename: 'TabTrail-macOS-offline.html',
    archiveLabel: 'Source Archive (.zip)',
    archiveHref: 'https://github.com/itsmaazdev/TabTrail/archive/refs/heads/main.zip',
    pwaHint: 'Safari: File → Add to Dock · Chrome: Install icon',
    cliCommand: 'git clone https://github.com/itsmaazdev/TabTrail.git && cd TabTrail && npm i && npm run dev',
  },
  {
    id: 'windows',
    name: 'Windows',
    badge: 'Windows 10 / 11 · x64 & ARM64',
    summary:
      'Double-click the self-contained offline HTML app in Edge or Chrome, or install TabTrail as a native Start Menu window via PWA.',
    offlineLabel: 'Download Offline App (.html)',
    offlineHref: '/TabTrail-offline.html',
    offlineFilename: 'TabTrail-Windows-offline.html',
    archiveLabel: 'Source Archive (.zip)',
    archiveHref: 'https://github.com/itsmaazdev/TabTrail/archive/refs/heads/main.zip',
    pwaHint: 'Edge / Chrome: Click Install TabTrail in address bar',
    cliCommand: 'git clone https://github.com/itsmaazdev/TabTrail.git && cd TabTrail && npm i && npm run dev',
  },
  {
    id: 'linux',
    name: 'Linux',
    badge: 'Ubuntu · Fedora · Arch',
    summary:
      'Run offline in any desktop browser without dependencies, install as a Chromium/Chrome app window, or build from the .tar.gz source tarball.',
    offlineLabel: 'Download Offline App (.html)',
    offlineHref: '/TabTrail-offline.html',
    offlineFilename: 'TabTrail-Linux-offline.html',
    archiveLabel: 'Source Tarball (.tar.gz)',
    archiveHref: 'https://github.com/itsmaazdev/TabTrail/archive/refs/heads/main.tar.gz',
    pwaHint: 'Chromium / Chrome: Menu → Install TabTrail',
    cliCommand: 'curl -L https://github.com/itsmaazdev/TabTrail/archive/refs/heads/main.tar.gz | tar xz',
  },
];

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
