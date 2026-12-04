import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { ThemeId } from '../lib/useTheme';
import { THEME_OPTIONS } from '../lib/useTheme';

interface ThemeSwitcherProps {
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
}

export default function ThemeSwitcher({ theme, onChangeTheme }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();
  const activeOption = THEME_OPTIONS.find((option) => option.id === theme) ?? THEME_OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Color theme: ${activeOption.label}`}
        title={`Theme: ${activeOption.label}`}
        className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-plum)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full border border-[var(--border-strong)]"
          style={{ backgroundColor: activeOption.swatch }}
        />
        <span className="hidden sm:inline">{activeOption.label}</span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={`text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Color themes"
          className="theme-panel bhtce-fade absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
        >
          {THEME_OPTIONS.map((option) => {
            const isActive = option.id === theme;
            return (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  onChangeTheme(option.id);
                  setOpen(false);
                }}
                className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isActive
                    ? 'bg-[var(--bg-pill-lavender)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-[var(--border-strong)]"
                  style={{ backgroundColor: option.swatch }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-[var(--text-primary)]">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-[var(--text-muted)]">
                    {option.description}
                  </span>
                </span>
                {isActive && (
                  <Check
                    size={13}
                    className="mt-0.5 shrink-0 text-[var(--text-plum)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
