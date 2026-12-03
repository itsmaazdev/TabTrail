export interface SimulatedLink {
  label: string;
  url: string;
  description: string;
}

export interface SimulatedPage {
  url: string;
  domain: string;
  category: string;
  title: string;
  summary: string;
  links: SimulatedLink[];
}

const KNOWN_PAGES: Record<string, Omit<SimulatedPage, 'url'>> = {
  'about:newtab': {
    domain: 'about:newtab',
    category: 'Start Page',
    title: 'New Tab — BHTCE Sandbox',
    summary:
      'Start a fresh browsing trail in this tab. Click any destination below or type any domain (e.g. "google", "youtube.com", "localhost:5173") into the address bar above.',
    links: [
      { label: 'Google', url: 'google.com', description: 'Search & web portal' },
      { label: 'YouTube', url: 'youtube.com', description: 'Video streaming hub' },
      { label: 'GitHub', url: 'github.com', description: 'Code hosting & repositories' },
      { label: 'Wikipedia', url: 'wikipedia.org', description: 'Free encyclopedia' },
      { label: 'React Docs', url: 'react.dev', description: 'UI component library documentation' },
      { label: 'LeetCode', url: 'leetcode.com', description: 'DSA & coding interview problems' },
    ],
  },
  'google.com': {
    domain: 'google.com',
    category: 'Search Engine',
    title: 'Google',
    summary:
      'Simulated Google Search page inside BHTCE. Run a query below or follow a result link to advance the active tab history chain.',
    links: [
      { label: 'Wikipedia — Doubly linked list', url: 'wikipedia.org', description: 'Pointer invariants & O(1) insertion/deletion' },
      { label: 'GitHub — TabTrail Repository', url: 'github.com', description: 'Deterministic browser history & MRU engine' },
      { label: 'LeetCode — Design Browser History', url: 'leetcode.com', description: 'Classic doubly linked list problem' },
      { label: 'Python Documentation', url: 'docs.python.org', description: 'Official Python 3 standard library reference' },
    ],
  },
  'youtube.com': {
    domain: 'youtube.com',
    category: 'Video Platform',
    title: 'YouTube',
    summary:
      'Simulated YouTube feed. Clicking a channel or related documentation link pushes a new HistoryNode onto the active tab tail.',
    links: [
      { label: 'React Conf Talks', url: 'react.dev', description: 'Concurrent UI & deterministic state patterns' },
      { label: 'Python Tutorials', url: 'docs.python.org', description: 'Language walkthroughs & guides' },
      { label: 'GitHub Open Source', url: 'github.com', description: 'Explore trending engineering repos' },
    ],
  },
  'github.com': {
    domain: 'github.com',
    category: 'Developer Platform',
    title: 'GitHub',
    summary:
      'Simulated GitHub workspace. Navigate to documentation or research links below to inspect forward-history truncation after going Back.',
    links: [
      { label: 'React Documentation', url: 'react.dev', description: 'Modern React hooks & rendering architecture' },
      { label: 'arXiv CS.DS Papers', url: 'arxiv.org', description: 'Data structures & algorithms preprints' },
      { label: 'Python 3 Docs', url: 'docs.python.org', description: 'Core language reference' },
    ],
  },
  'wikipedia.org': {
    domain: 'wikipedia.org',
    category: 'Encyclopedia',
    title: 'Wikipedia',
    summary:
      'A doubly linked list is a linked data structure that consists of sequentially linked records called nodes, each carrying prev and next references.',
    links: [
      { label: 'arXiv Research', url: 'arxiv.org', description: 'Academic papers on persistent data structures' },
      { label: 'LeetCode Practice', url: 'leetcode.com', description: 'Apply DLL & LRU Cache patterns' },
      { label: 'GitHub', url: 'github.com', description: 'Browse source code implementations' },
    ],
  },
  'docs.python.org': {
    domain: 'docs.python.org',
    category: 'Documentation',
    title: 'Python 3 Documentation',
    summary:
      'Official Python documentation: collections.OrderedDict, deque, typing, and deterministic state testing.',
    links: [
      { label: 'GitHub', url: 'github.com', description: 'CPython & ecosystem repositories' },
      { label: 'Wikipedia', url: 'wikipedia.org', description: 'Algorithmic complexity & data structures' },
      { label: 'React Docs', url: 'react.dev', description: 'Frontend architecture reference' },
    ],
  },
  'python.org': {
    domain: 'python.org',
    category: 'Documentation',
    title: 'Python.org',
    summary:
      'Python programming language home page. Jump to docs, repositories, or algorithm practice.',
    links: [
      { label: 'Python 3 Docs', url: 'docs.python.org', description: 'Standard library & tutorials' },
      { label: 'GitHub', url: 'github.com', description: 'Open-source Python packages' },
    ],
  },
  'react.dev': {
    domain: 'react.dev',
    category: 'UI Framework',
    title: 'React — The library for web and native user interfaces',
    summary:
      'Build user interfaces out of individual pieces called components driven by pure reducer state transitions.',
    links: [
      { label: 'GitHub', url: 'github.com', description: 'Explore React repositories' },
      { label: 'MDN Web Docs', url: 'developer.mozilla.org', description: 'Web platform & History API docs' },
      { label: 'LeetCode', url: 'leetcode.com', description: 'Frontend & DSA challenges' },
    ],
  },
  'leetcode.com': {
    domain: 'leetcode.com',
    category: 'DSA Practice',
    title: 'LeetCode — Design Browser History & LRU Cache',
    summary:
      'Practice O(1) cursor navigation, forward-branch truncation on visit, and O(1) Most-Recently-Used tab eviction.',
    links: [
      { label: 'Wikipedia', url: 'wikipedia.org', description: 'Review linked list & cache theory' },
      { label: 'Python Docs', url: 'docs.python.org', description: 'Reference collections & deque' },
      { label: 'GitHub', url: 'github.com', description: 'Compare clean implementations' },
    ],
  },
  'arxiv.org': {
    domain: 'arxiv.org',
    category: 'Research',
    title: 'arXiv.org — Computer Science Archive',
    summary:
      'Open-access archive for data structures, deterministic state machines, and software verification papers.',
    links: [
      { label: 'Wikipedia', url: 'wikipedia.org', description: 'Background references' },
      { label: 'GitHub', url: 'github.com', description: 'Reference code artifacts' },
    ],
  },
  'example.com': {
    domain: 'example.com',
    category: 'RFC 2606 Domain',
    title: 'Example Domain',
    summary:
      'This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination.',
    links: [
      { label: 'Wikipedia', url: 'wikipedia.org', description: 'Learn about reserved domains' },
      { label: 'New Tab', url: 'about:newtab', description: 'Return to start page' },
    ],
  },
};

export function getSimulatedPage(url: string, fallbackTitle: string): SimulatedPage {
  if (url === 'about:newtab') {
    return { url, ...KNOWN_PAGES['about:newtab'] };
  }

  let domain = url;
  let pathLabel = '';
  try {
    const parsed = new URL(url);
    domain = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    pathLabel = parsed.pathname !== '/' ? `${parsed.pathname}${parsed.search}` : '';
  } catch {
    domain = url;
  }

  const known = KNOWN_PAGES[domain];
  if (known) {
    return {
      url,
      domain: pathLabel ? `${domain}${pathLabel}` : known.domain,
      category: known.category,
      title: fallbackTitle || known.title,
      summary: pathLabel
        ? `Opened path "${pathLabel}" on ${domain}. Every link below dispatches VISIT inside this tab's history chain.`
        : known.summary,
      links: known.links,
    };
  }

  return {
    url,
    domain: pathLabel ? `${domain}${pathLabel}` : domain,
    category: 'Simulated Web Page',
    title: fallbackTitle || domain,
    summary: `Loaded "${url}" inside the BHTCE browser sandbox. Switch to Live Frame to attempt an inline embed or click Open in New Tab to launch the live site directly.`,
    links: [
      { label: 'Google', url: 'google.com', description: 'Open Google Search' },
      { label: 'GitHub', url: 'github.com', description: 'Open GitHub' },
      { label: 'Wikipedia', url: 'wikipedia.org', description: 'Open Wikipedia' },
      { label: 'New Tab', url: 'about:newtab', description: 'Return to start page' },
    ],
  };
}
