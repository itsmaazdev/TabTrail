/** URL normalization + a friendly simulated page title. */

const BRAND_NAMES: Record<string, string> = {
  'google.com': 'Google',
  'youtube.com': 'YouTube',
  'github.com': 'GitHub',
  'wikipedia.org': 'Wikipedia',
  'stackoverflow.com': 'Stack Overflow',
  'leetcode.com': 'LeetCode',
  'python.org': 'Python Docs',
  'developer.mozilla.org': 'MDN Web Docs',
  'reddit.com': 'Reddit',
  'x.com': 'X',
  'linkedin.com': 'LinkedIn',
  'news.ycombinator.com': 'Hacker News',
};

export type NormalizedUrl =
  | { ok: true; url: string; title: string }
  | { ok: false; error: string };

const INTERNAL_PAGE = /^about:[a-z0-9_-]+$/i;
const HAS_SCHEME = /^([a-z][a-z0-9+-]*):/i;
const HOSTNAME = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

function titleCase(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function brandFor(hostname: string): string | null {
  for (const [domain, brand] of Object.entries(BRAND_NAMES)) {
    if (hostname === domain || hostname.endsWith(`.${domain}`)) return brand;
  }
  return null;
}

function deriveTitle(parsed: URL): string {
  const hostname = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const brand = brandFor(hostname);
  const base = brand ?? titleCase(hostname.split('.')[0] ?? hostname);
  const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
  return path ? `${base} · ${path}` : base;
}

function internalTitle(url: string): string {
  switch (url) {
    case 'about:newtab':
      return 'New Tab';
    case 'about:blank':
      return 'Blank Page';
    default:
      return 'Internal Page';
  }
}

/**
 * Normalizes a user-typed URL. Bare domains get https://, the current URL is
 * detected by callers (RELOAD), and malformed input is rejected without ever
 * mutating history.
 */
export function normalizeUrl(raw: string): NormalizedUrl {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'URL is empty' };
  if (/\s/.test(trimmed)) return { ok: false, error: `URL "${trimmed}" contains whitespace` };

  if (INTERNAL_PAGE.test(trimmed)) {
    const url = trimmed.toLowerCase();
    return { ok: true, url, title: internalTitle(url) };
  }

  const schemeMatch = HAS_SCHEME.exec(trimmed);
  const scheme = schemeMatch?.[1]?.toLowerCase();
  if (scheme && scheme !== 'http' && scheme !== 'https') {
    return {
      ok: false,
      error: `Unsupported URL scheme "${scheme}:" — only http and https are allowed`,
    };
  }

  let candidate = trimmed;
  if (!scheme) {
    const hostPart = trimmed.split('/')[0] ?? '';
    const host = hostPart.split(':')[0] ?? '';
    if (!HOSTNAME.test(host)) return { ok: false, error: `Malformed URL "${trimmed}"` };
    candidate = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname) return { ok: false, error: `Malformed URL "${trimmed}"` };
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: `Unsupported URL scheme "${parsed.protocol}"` };
    }
    return { ok: true, url: parsed.toString(), title: deriveTitle(parsed) };
  } catch {
    return { ok: false, error: `Malformed URL "${trimmed}"` };
  }
}
