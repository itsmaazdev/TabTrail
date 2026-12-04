import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Globe,
  Plus,
  RefreshCw,
} from 'lucide-react';

export type CycleDirection = 'NEXT' | 'PREV';
export type CycleMode = 'LINEAR' | 'MRU';

interface NavigationBarProps {
  canGoBack: boolean;
  canGoForward: boolean;
  currentUrl: string;
  /** Bumps on every engine action so the field re-syncs after RESET/errors. */
  syncKey?: number;
  /** Bumps on VISIT/RELOAD actions to fire the 2px address-bar progress beam. */
  progressTrigger?: number;
  /** When false, Window-scope cycling and New Tab controls are hosted in TabStrip. */
  showWindowControls?: boolean;
  onVisit: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onCycle: (direction: CycleDirection, mode: CycleMode) => void;
  onOpenTab: () => void;
}

const LOCAL_HOST_PORT = /^(localhost|127\.0\.0\.1)(:\d+)?(?:[/?#].*)?$/i;
const BARE_DOMAIN_LABEL = /^[a-z0-9][a-z0-9-]*$/i;

/**
 * Auto-normalizes bare single-word domains (e.g. "google" -> "google.com")
 * and local dev hosts ("localhost:5173" -> "http://localhost:5173") while
 * preserving dotted domains ("github.com") and deliberately malformed inputs
 * ("http://", "", "ftp://bad") so error demos still reach the engine.
 */
export function resolveSmartUrl(raw: string): string {
  const trimmed = raw.trim();
  if (LOCAL_HOST_PORT.test(trimmed)) {
    return `http://${trimmed}`;
  }
  if (BARE_DOMAIN_LABEL.test(trimmed)) {
    return `${trimmed.toLowerCase()}.com`;
  }
  return raw;
}

const ROUND_BUTTON =
  'flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-pill-lavender)] hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export default function NavigationBar({
  canGoBack,
  canGoForward,
  currentUrl,
  syncKey,
  progressTrigger = 0,
  showWindowControls = true,
  onVisit,
  onBack,
  onForward,
  onReload,
  onCycle,
  onOpenTab,
}: NavigationBarProps) {
  const [draft, setDraft] = useState(currentUrl);
  const [mode, setMode] = useState<CycleMode>('LINEAR');
  const [localBeamTick, setLocalBeamTick] = useState(0);

  useEffect(() => {
    setDraft(currentUrl);
  }, [currentUrl, syncKey]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalBeamTick((tick) => tick + 1);
    onVisit(resolveSmartUrl(draft));
  };

  const handleReload = () => {
    setLocalBeamTick((tick) => tick + 1);
    onReload();
  };

  const beamKey = progressTrigger + localBeamTick;

  return (
    <div className="relative flex flex-wrap items-center gap-2.5 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-[var(--studio-card-shadow)]">
      <div className="flex select-none items-center gap-1.5" role="group" aria-label="Page navigation">
        <button
          type="button"
          onClick={onBack}
          title={canGoBack ? 'Back (Alt+Left)' : 'Back — already at start of history'}
          aria-label="Back"
          className={`${ROUND_BUTTON} ${
            canGoBack
              ? 'cursor-pointer'
              : 'cursor-not-allowed opacity-45 hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          <ArrowLeft size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onForward}
          title={canGoForward ? 'Forward (Alt+Right)' : 'Forward — no forward history available'}
          aria-label="Forward"
          className={`${ROUND_BUTTON} ${
            canGoForward
              ? 'cursor-pointer'
              : 'cursor-not-allowed opacity-45 hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          <ArrowRight size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleReload}
          title="Reload the current page"
          aria-label="Reload"
          className={ROUND_BUTTON}
        >
          <RefreshCw size={13} aria-hidden="true" />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex min-w-[200px] flex-1 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] py-1 pl-3.5 pr-1 transition-colors focus-within:border-[var(--accent-plum)]"
      >
        <Globe size={13} className="shrink-0 text-[var(--text-plum)]" aria-hidden="true" />
        <input
          aria-label="Address bar"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          spellCheck={false}
          placeholder='Enter a URL or bare host (e.g. "google" or "github.com")'
          className="min-w-0 flex-1 bg-transparent font-editorial-mono text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-[var(--accent-plum)] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-plum-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Visit
        </button>
      </form>

      {showWindowControls && (
        <>
          <div className="flex items-center gap-1.5">
            <div className="flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('LINEAR')}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  mode === 'LINEAR'
                    ? 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Linear
              </button>
              <button
                type="button"
                onClick={() => setMode('MRU')}
                className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                  mode === 'MRU'
                    ? 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                MRU
              </button>
            </div>
            <button
              type="button"
              onClick={() => onCycle('PREV', mode)}
              title={`Previous tab (${mode.toLowerCase()} order)`}
              aria-label="Previous tab"
              className={ROUND_BUTTON}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span className="hidden text-[11px] uppercase tracking-wider text-[var(--text-muted)] sm:inline">
              tab
            </span>
            <button
              type="button"
              onClick={() => onCycle('NEXT', mode)}
              title={`Next tab (${mode.toLowerCase()} order)`}
              aria-label="Next tab"
              className={ROUND_BUTTON}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTab}
            className="hidden items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-pill-lavender)] sm:flex"
          >
            <Plus size={12} aria-hidden="true" />
            New tab
          </button>
        </>
      )}

      {/* 2px Address-Bar Progress Beam (220ms) on VISIT / RELOAD */}
      {beamKey > 0 && (
        <motion.span
          key={`nav-beam-${beamKey}`}
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[var(--accent-plum)] via-[var(--accent-amber)] to-[var(--accent-plum)]"
        />
      )}
    </div>
  );
}
