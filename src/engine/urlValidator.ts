/**
 * URL validation and normalization for the Phase 1 engine.
 *
 * Rules:
 *  - `about:newtab` is accepted and normalized to lowercase.
 *  - Input is trimmed; blank input is rejected.
 *  - Internal whitespace, missing hostnames and unsupported schemes are rejected.
 *  - Bare valid domains are upgraded to https (`github.com/docs` →
 *    `https://github.com/docs`).
 *  - URLs longer than 2048 characters are rejected.
 */

export const MAX_URL_LENGTH = 2048;

export const NEW_TAB_URL = 'about:newtab';
export const NEW_TAB_TITLE = 'New Tab';

export type UrlValidation =
  | { ok: true; url: string; title: string }
  | { ok: false; error: string };

const HOSTNAME = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const HAS_SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const HOST_WITH_PORT = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}:\d+(?:[/?#]|$)/i;

const KNOWN_TITLES: Record<string, string> = {
  'google.com': 'Google',
  'youtube.com': 'YouTube',
  'github.com': 'GitHub',
  'wikipedia.org': 'Wikipedia',
  'stackoverflow.com': 'Stack Overflow',
  'leetcode.com': 'LeetCode',
  'python.org': 'Python Docs',
  'developer.mozilla.org': 'MDN Web Docs',
  'reddit.com': 'Reddit',
  'example.com': 'Example Domain',
  'news.ycombinator.com': 'Hacker News',
};

function knownTitle(hostname: string): string | null {
  for (const [domain, title] of Object.entries(KNOWN_TITLES)) {
    if (hostname === domain || hostname.endsWith(`.${domain}`)) return title;
  }
  return null;
}

/** Human-friendly page title used for history nodes. */
export function titleForUrl(url: string): string {
  if (url === NEW_TAB_URL) return NEW_TAB_TITLE;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  const hostname = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const known = knownTitle(hostname);
  if (known) {
    return parsed.pathname && parsed.pathname !== '/' ? `${known} · ${parsed.pathname}` : known;
  }
  const label = hostname.split('.')[0] ?? hostname;
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : hostname;
}

/**
 * Validates and normalizes a URL, returning a friendly title on success or a
 * concrete diagnostic on failure.
 */
export function normalizeUrl(raw: string): UrlValidation {
  const trimmed = raw.trim();

  if (!trimmed) return { ok: false, error: 'URL is empty' };
  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      error: `URL is ${trimmed.length} characters long (limit ${MAX_URL_LENGTH})`,
    };
  }
  if (/\s/.test(trimmed)) return { ok: false, error: 'URL contains whitespace' };

  if (/^about:/i.test(trimmed)) {
    if (/^about:newtab$/i.test(trimmed)) {
      return { ok: true, url: NEW_TAB_URL, title: NEW_TAB_TITLE };
    }
    return { ok: false, error: 'Unsupported URL scheme "about:" — only about:newtab is allowed' };
  }

  const isHttp = /^https?:\/\//i.test(trimmed);
  let candidate = trimmed;

  if (!isHttp) {
    const schemeMatch = HAS_SCHEME.exec(trimmed);
    const looksLikeHostAndPort = HOST_WITH_PORT.test(trimmed);
    if (schemeMatch && !looksLikeHostAndPort) {
      const scheme = schemeMatch[1]?.toLowerCase() ?? 'unknown';
      return { ok: false, error: `Unsupported URL scheme "${scheme}:" (only http and https)` };
    }

    const hostPart = trimmed.split(/[/?#]/)[0] ?? '';
    const hostname = hostPart.split(':')[0] ?? '';
    if (!HOSTNAME.test(hostname)) {
      return { ok: false, error: `Malformed URL "${trimmed}" — missing or invalid hostname` };
    }
    candidate = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname) {
      return { ok: false, error: `Malformed URL "${trimmed}" — missing hostname` };
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: `Unsupported URL scheme "${parsed.protocol}"` };
    }
    return { ok: true, url: parsed.toString(), title: titleForUrl(parsed.toString()) };
  } catch {
    return { ok: false, error: `Malformed URL "${trimmed}"` };
  }
}
