import type { ThemeId } from '../lib/useTheme';
import { THEME_OPTIONS } from '../lib/useTheme';

interface ThemeSwitcherProps {
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
}

export default function ThemeSwitcher({ theme, onChangeTheme }: ThemeSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center rounded-[var(--radius-sm)] border border-line bg-surface-1 p-0.5 text-xs"
    >
      {THEME_OPTIONS.map((option) => {
        const isActive = option.id === theme;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChangeTheme(option.id)}
            aria-pressed={isActive}
            title={`${option.label} — ${option.description}`}
            className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              isActive
                ? 'bg-surface-3 text-ink-1 shadow-xs'
                : 'text-ink-3 hover:text-ink-1'
            }`}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full border border-line-strong"
              style={{ backgroundColor: option.swatch }}
            />
            <span className="hidden sm:inline">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
