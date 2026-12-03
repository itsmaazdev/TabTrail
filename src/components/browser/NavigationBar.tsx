import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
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
  onVisit: (url: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onCycle: (direction: CycleDirection, mode: CycleMode) => void;
  onOpenTab: () => void;
}

const ROUND_BUTTON =
  'flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-[#0a0d13] text-slate-300 transition-colors hover:border-white/20 hover:bg-white/5 hover:text-white';

export default function NavigationBar({
  canGoBack,
  canGoForward,
  currentUrl,
  syncKey,
  onVisit,
  onBack,
  onForward,
  onReload,
  onCycle,
  onOpenTab,
}: NavigationBarProps) {
  const [draft, setDraft] = useState(currentUrl);
  const [mode, setMode] = useState<CycleMode>('LINEAR');

  useEffect(() => {
    setDraft(currentUrl);
  }, [currentUrl, syncKey]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onVisit(draft);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-white/5 bg-[#11151d] px-3 py-2">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onBack}
          title={canGoBack ? 'Back' : 'Back — already at start of history'}
          aria-label="Back"
          className={`${ROUND_BUTTON} ${canGoBack ? '' : 'text-slate-600 hover:text-slate-500'}`}
        >
          <ArrowLeft size={13} />
        </button>
        <button
          type="button"
          onClick={onForward}
          title={canGoForward ? 'Forward' : 'Forward — no forward history available'}
          aria-label="Forward"
          className={`${ROUND_BUTTON} ${canGoForward ? '' : 'text-slate-600 hover:text-slate-500'}`}
        >
          <ArrowRight size={13} />
        </button>
        <button
          type="button"
          onClick={onReload}
          title="Reload the current page"
          aria-label="Reload"
          className={ROUND_BUTTON}
        >
          <RefreshCw size={13} />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-white/10 bg-[#0a0d13] px-2.5 py-1.5 transition-colors focus-within:border-sky-400/60"
      >
        <Globe size={13} className="shrink-0 text-emerald-400/80" />
        <input
          aria-label="Address bar"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          spellCheck={false}
          placeholder="Enter a URL, e.g. github.com"
          className="min-w-0 flex-1 bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-600"
        />
        <button
          type="submit"
          className="shrink-0 rounded bg-sky-500/90 px-2 py-1 text-[10px] font-semibold text-slate-950 transition-colors hover:bg-sky-400"
        >
          Visit
        </button>
      </form>

      <div className="flex items-center gap-1.5">
        <div className="flex items-center rounded-md border border-white/10 bg-[#0a0d13] p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => setMode('LINEAR')}
            className={`rounded px-1.5 py-0.5 transition-colors ${
              mode === 'LINEAR' ? 'bg-sky-400/15 text-sky-300' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Linear
          </button>
          <button
            type="button"
            onClick={() => setMode('MRU')}
            className={`rounded px-1.5 py-0.5 transition-colors ${
              mode === 'MRU' ? 'bg-sky-400/15 text-sky-300' : 'text-slate-500 hover:text-slate-300'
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
          <ChevronLeft size={14} />
        </button>
        <span className="hidden text-[9px] uppercase tracking-wider text-slate-500 sm:inline">tab</span>
        <button
          type="button"
          onClick={() => onCycle('NEXT', mode)}
          title={`Next tab (${mode.toLowerCase()} order)`}
          aria-label="Next tab"
          className={ROUND_BUTTON}
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenTab}
        className="hidden items-center gap-1.5 rounded-md border border-white/10 bg-[#0a0d13] px-2 py-1.5 text-[10px] font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white sm:flex"
      >
        <Plus size={11} />
        New tab
      </button>
    </div>
  );
}
