import { ArrowRight, Play, ShieldCheck } from 'lucide-react';
import type { PresetId } from '../../content/landing';
import { LANDING_FOOTER, LANDING_HERO, LANDING_NAV, REPO_LINKS } from '../../content/landing';
import type { ThemeId } from '../../lib/useTheme';
import ThemeSwitcher from '../ThemeSwitcher';
import HeroPreview from './HeroPreview';
import FeatureBento from './FeatureBento';
import GuidedPresets from './GuidedPresets';
import EngineeringProof from './EngineeringProof';

function GitHubIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 0.297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

interface LandingPageProps {
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onLaunchEngine: () => void;
  onLaunchPreset: (presetId: PresetId) => void;
}

export default function LandingPage({
  theme,
  onChangeTheme,
  onLaunchEngine,
  onLaunchPreset,
}: LandingPageProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink-1">
      {/* Subtle single ambient radial gradient adapting to active theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px]"
        style={{
          background:
            'radial-gradient(60% 55% at 50% 0%, color-mix(in srgb, var(--color-filament) 7%, transparent), transparent 75%)',
        }}
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-filament/30 bg-filament-quiet text-filament">
              <ShieldCheck size={16} aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight">{LANDING_NAV.brand}</span>
            <span className="hidden text-xs text-ink-3 sm:inline">
              · {LANDING_NAV.brandSub}
            </span>
          </a>

          <nav aria-label="Landing sections" className="hidden items-center gap-6 md:flex">
            {LANDING_NAV.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-ink-2 transition-colors hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeSwitcher theme={theme} onChangeTheme={onChangeTheme} />
            <a
              href={REPO_LINKS.repo}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Inspect reducer and Vitest suite on GitHub"
              title="Inspect reducer & Vitest suite on GitHub"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-line bg-surface-1 text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <GitHubIcon />
            </a>
            <button
              type="button"
              onClick={onLaunchEngine}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-filament/40 bg-filament px-3.5 py-1.5 text-sm font-medium text-on-filament transition-colors hover:bg-filament-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {LANDING_NAV.cta}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative">
        {/* Hero Section */}
        <section className="mx-auto w-full max-w-[1160px] px-4 pb-12 pt-14 sm:px-6 md:pb-20 md:pt-24">
          <div className="max-w-3xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-filament">
              {LANDING_HERO.eyebrow}
            </p>
            <h1 className="mt-4 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink-1 sm:text-5xl">
              {LANDING_HERO.headline}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2 sm:text-lg">
              {LANDING_HERO.subtext}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onLaunchEngine}
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-filament bg-filament px-5 py-2.5 text-sm font-semibold text-on-filament transition-colors hover:bg-filament-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {LANDING_HERO.primaryCta}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onLaunchPreset('guided-demo')}
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-line-strong bg-surface-1 px-5 py-2.5 text-sm font-medium text-ink-1 transition-colors hover:border-ink-3/50 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <Play size={14} className="text-cursor" aria-hidden="true" />
                {LANDING_HERO.secondaryCta}
              </button>
            </div>
          </div>

          <div className="mt-12 md:mt-16">
            <HeroPreview theme={theme} />
          </div>
        </section>

        {/* Feature Bento Grid (3 cards) */}
        <FeatureBento />

        {/* Guided Preset Scenarios (3 one-click starter buttons) */}
        <GuidedPresets onSelectPreset={onLaunchPreset} />

        {/* Engineering Proof & 6-Invariant Checklist */}
        <EngineeringProof />
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface-1/40">
        <div className="mx-auto flex w-full max-w-[1160px] flex-col justify-between gap-3 px-4 py-8 text-xs text-ink-3 sm:flex-row sm:items-center sm:px-6">
          <p>{LANDING_FOOTER.summary}</p>
          <p className="font-mono text-ink-3">{LANDING_FOOTER.stack}</p>
        </div>
      </footer>
    </div>
  );
}
