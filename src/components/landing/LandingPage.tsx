import { ArrowRight, ArrowUpRight, CheckCircle2, GitBranch, Globe, Mail, Play, Scissors, Shuffle } from 'lucide-react';
import type { PresetId } from '../../content/landing';
import { LANDING_FOOTER, LANDING_HERO, LANDING_NAV, REPO_LINKS } from '../../content/landing';
import type { ThemeId } from '../../lib/useTheme';
import { handlePointerGlow } from '../../lib/usePointerGlow';
import ThemeSwitcher from '../ThemeSwitcher';
import HeroPreview from './HeroPreview';
import ProblemSection from './ProblemSection';
import FeatureBento from './FeatureBento';
import GuidedPresets from './GuidedPresets';
import InvariantsSection from './InvariantsSection';
import EngineeringProof from './EngineeringProof';
import DownloadSection from './DownloadSection';

function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0.297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

const HERO_FEATURE_CHIPS = [
  { label: 'Doubly-Linked List', Icon: GitBranch },
  { label: 'MRU Tab Queue', Icon: Shuffle },
  { label: 'Forward Truncation', Icon: Scissors },
  { label: 'Vitest Verified', Icon: CheckCircle2 },
] as const;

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
    <div className="min-h-screen bg-[var(--bg-page)] font-[Inter,sans-serif] text-[var(--text-primary)]">
      {/* 1. Sticky Minimal Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <a
            href="#top"
            title={LANDING_NAV.brandTitle}
            className="flex items-baseline gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span className="font-editorial text-2xl font-bold text-[var(--text-plum-deep)]">
              {LANDING_NAV.brand}
            </span>
            <span className="hidden font-editorial-mono text-[11px] font-medium text-[var(--text-muted)] xl:inline">
              {LANDING_NAV.brandSub}
            </span>
          </a>

          <nav aria-label="Landing sections" className="hidden items-center gap-6 text-sm font-medium text-[var(--text-secondary)] lg:flex">
            {LANDING_NAV.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap transition-colors hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ThemeSwitcher theme={theme} onChangeTheme={onChangeTheme} />
            <a
              href={REPO_LINKS.repo}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Inspect reducer and Vitest suite on GitHub"
              title="Inspect reducer & Vitest suite on GitHub"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-plum)]/50 hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <GitHubIcon />
            </a>
            <button
              type="button"
              onClick={onLaunchEngine}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-plum)] px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[var(--accent-plum-hover)] sm:px-5 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span>{LANDING_NAV.cta}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 2. Two-Column Editorial Hero + Floating Live Window */}
        <section className="editorial-hero-bg">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
            {/* Left Copy Column */}
            <div className="lg:col-span-6">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-xs">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[var(--accent-plum)] text-[10px] font-bold text-white">
                  T
                </span>
                <span>6/6 Automated Invariants · Pure Reducer</span>
              </div>

              <h1 className="font-editorial text-4xl font-bold leading-[1.08] text-[var(--text-primary)] sm:text-5xl lg:text-[54px]">
                See how <span className="text-[var(--text-plum)]">browser history</span> and MRU tab switching actually work.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-[1.65] text-[var(--text-secondary)] sm:text-lg">
                {LANDING_HERO.subtext}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onLaunchEngine}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-plum)] px-6 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[var(--accent-plum-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <span>{LANDING_HERO.primaryCta}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchPreset('guided-demo')}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-medium text-[var(--text-plum-deep)] transition-colors hover:border-[var(--accent-plum)]/40 hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <Play size={13} className="text-[var(--text-plum)]" aria-hidden="true" />
                  <span>{LANDING_HERO.secondaryCta}</span>
                </button>
              </div>

              {/* 2x2 Quick Feature Chips */}
              <div className="mt-8 grid max-w-md grid-cols-2 gap-2.5">
                {HERO_FEATURE_CHIPS.map(({ label, Icon }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-2 text-[11px] font-medium text-[var(--text-secondary)] sm:px-4 sm:text-xs"
                  >
                    <Icon size={13} className="shrink-0 text-[var(--text-plum)]" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Right Column: Floating App Window */}
            <div className="lg:col-span-6">
              <HeroPreview theme={theme} />
            </div>
          </div>
        </section>

        {/* 3. The Problem Section */}
        <ProblemSection />

        {/* 4. Core Architecture Section (Interactive Numbered Tabs) */}
        <FeatureBento />

        {/* 5. Guided Preset Scenarios */}
        <GuidedPresets onSelectPreset={onLaunchPreset} />

        {/* 6. Automated Invariants Section */}
        <InvariantsSection />

        {/* 7. Engineering Proof & Q&A Accordion */}
        <EngineeringProof />

        {/* 8. Multi-OS Download & Install Section */}
        <DownloadSection />

        {/* 9. Final CTA Panel */}
        <section className="mx-auto w-full max-w-6xl px-6 pb-16 md:pb-24">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cta-wash)] px-6 py-14 text-center sm:px-12">
            <h2 className="mx-auto max-w-2xl font-editorial text-3xl font-bold leading-[1.15] text-[var(--text-primary)] sm:text-4xl">
              Inspect every browser transition in real time.
            </h2>
            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={onLaunchEngine}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-plum)] px-7 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[var(--accent-plum-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span>Launch Engine</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-4 text-xs text-[var(--text-muted)]">
              Free &amp; open source · Runs locally in your browser
            </p>
          </div>
        </section>
      </main>

      {/* Editorial Multi-Column Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/60">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-6">
              <span className="font-editorial text-2xl font-bold text-[var(--text-plum-deep)]">
                TabTrail
              </span>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
                {LANDING_FOOTER.summary}
              </p>

              {/* Theme-Adaptive Portfolio & Contact Box */}
              <div
                onMouseMove={handlePointerGlow}
                className="theme-panel bento-glow mt-5 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--studio-card-shadow)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--studio-rail-bg)] font-editorial text-xs font-bold text-[var(--studio-rail-text)]">
                      MK
                    </span>
                    <div>
                      <p className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                        Built by Maaz Khan
                      </p>
                      <p className="text-xs font-medium text-[var(--text-primary)]">
                        Portfolio &amp; Direct Contact
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--studio-mint-border)] bg-[var(--studio-mint-bg)] px-2.5 py-0.5 font-editorial-mono text-[10px] font-semibold text-[var(--studio-mint-text)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--studio-mint-text)]" aria-hidden="true" />
                    Live
                  </span>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <a
                    href={LANDING_FOOTER.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={LANDING_FOOTER.portfolioLabel}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-plum)] px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[var(--accent-plum-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <Globe size={12} aria-hidden="true" />
                    <span>{LANDING_FOOTER.portfolioLabel}</span>
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>

                  <a
                    href={`mailto:${LANDING_FOOTER.email}`}
                    aria-label={LANDING_FOOTER.email}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 py-1.5 font-editorial-mono text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-plum)]/40 hover:bg-[var(--bg-pill-lavender)] hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <Mail size={12} aria-hidden="true" />
                    <span className="truncate">{LANDING_FOOTER.email}</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="md:col-span-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                Explore
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                {LANDING_NAV.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="transition-colors hover:text-[var(--text-plum)]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                Source &amp; Proof
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                <li>
                  <a
                    href={REPO_LINKS.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[var(--text-plum)]"
                  >
                    GitHub
                  </a>
                </li>
                <li>
                  <a
                    href={REPO_LINKS.reducer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[var(--text-plum)]"
                  >
                    Reducer Source
                  </a>
                </li>
                <li>
                  <a
                    href={REPO_LINKS.vitestSuite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[var(--text-plum)]"
                  >
                    Vitest Suite
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
            <p>Browser History &amp; Tab Cycle Engine</p>
            <p className="font-editorial-mono">{LANDING_FOOTER.stack}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
