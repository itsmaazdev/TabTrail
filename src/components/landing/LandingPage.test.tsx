// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LandingPage from './LandingPage';
import { buildPresetState, BENTO_FEATURES, GUIDED_PRESETS } from '../../content/landing';

afterEach(cleanup);

describe('LandingPage', () => {
  it('renders editorial hero CTAs, interactive architecture tabs, and 3 preset scenarios', () => {
    const onLaunchEngine = vi.fn();
    const onLaunchPreset = vi.fn();
    const onChangeTheme = vi.fn();

    render(
      <LandingPage
        theme="editorial"
        onChangeTheme={onChangeTheme}
        onLaunchEngine={onLaunchEngine}
        onLaunchPreset={onLaunchPreset}
      />,
    );

    expect(screen.getAllByRole('button', { name: /Launch Engine/i }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: /Run Guided Demo/i })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Inspect reducer and Vitest suite on GitHub/i }),
    ).toHaveAttribute('href', 'https://github.com/itsmaazdev/TabTrail');

    // Theme dropdown defaults to Editorial Plum and switches to Swiss Lab
    fireEvent.click(screen.getByRole('button', { name: /Color theme: Editorial Plum/i }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Swiss Lab/i }));
    expect(onChangeTheme).toHaveBeenCalledWith('swiss');

    // Architecture tabs update the right-hand detail card
    for (const feature of BENTO_FEATURES) {
      expect(screen.getByRole('tab', { name: new RegExp(feature.title, 'i') })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('tab', { name: /Linear vs\. MRU Tab Cycling/i }));
    expect(screen.getByText(/LINEAR strip · MRU stack/i)).toBeInTheDocument();

    for (const preset of GUIDED_PRESETS) {
      expect(screen.getByRole('button', { name: new RegExp(preset.title, 'i') })).toBeInTheDocument();
    }

    fireEvent.click(screen.getAllByRole('button', { name: /Launch Engine/i })[0]);
    expect(onLaunchEngine).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Run Guided Demo/i }));
    expect(onLaunchPreset).toHaveBeenCalledWith('guided-demo');
  });

  it('updates the interactive Hero Preview window on Visit, Back, and Cycle MRU', () => {
    render(
      <LandingPage
        theme="editorial"
        onChangeTheme={vi.fn()}
        onLaunchEngine={vi.fn()}
        onLaunchPreset={vi.fn()}
      />,
    );

    // Initially seeded at 4 nodes in Tab 1 (about:newtab -> google -> youtube -> github)
    expect(screen.getByText('4 nodes')).toBeInTheDocument();
    const backBtn = screen.getByRole('button', { name: /Back/i });
    const visitBtn = screen.getByRole('button', { name: /Visit/i });
    expect(backBtn).toHaveAttribute('data-guide-active', 'true');
    expect(visitBtn).not.toHaveAttribute('data-guide-active');

    // Back moves cursor, reveals forward badge, and shifts cue to Visit
    fireEvent.click(backBtn);
    expect(screen.getByText('fwd')).toBeInTheDocument();
    expect(backBtn).not.toHaveAttribute('data-guide-active');
    expect(visitBtn).toHaveAttribute('data-guide-active', 'true');

    // Visit from back state prunes forward branch, reports truncation, and clears cue
    fireEvent.click(visitBtn);
    expect(screen.getByText(/−1 fwd pruned/i)).toBeInTheDocument();
    expect(visitBtn).not.toHaveAttribute('data-guide-active');

    // Cycle MRU switches active tab from Tab 1 to Tab 3
    fireEvent.click(screen.getByRole('button', { name: 'Cycle MRU' }));
    expect(screen.getByText('1 node')).toBeInTheDocument();
  });

  it('renders all 6 invariants, source links, and interactive Q&A accordion', () => {
    render(
      <LandingPage
        theme="editorial"
        onChangeTheme={vi.fn()}
        onLaunchEngine={vi.fn()}
        onLaunchPreset={vi.fn()}
      />,
    );

    expect(screen.getByText('INV_ACTIVE_TAB_EXISTS')).toBeInTheDocument();
    expect(screen.getByText('INV_ACTION_LOG_MONOTONIC')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /browserEngine\.test\.ts/i }),
    ).toHaveAttribute(
      'href',
      'https://github.com/itsmaazdev/TabTrail/blob/main/src/engine/browserEngine.test.ts',
    );
    expect(
      screen.getByRole('link', { name: /browserEngine\.ts/i }),
    ).toHaveAttribute(
      'href',
      'https://github.com/itsmaazdev/TabTrail/blob/main/src/engine/browserEngine.ts',
    );

    expect(screen.getByText(/Why deterministic state\?/i)).toBeInTheDocument();
    const faqToggle = screen.getByRole('button', {
      name: /How does MRU differ from linear strip cycling\?/i,
    });
    expect(faqToggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(faqToggle);
    expect(faqToggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders macOS, Windows, and Linux download cards with offline HTML and GitHub archive links', () => {
    render(
      <LandingPage
        theme="editorial"
        onChangeTheme={vi.fn()}
        onLaunchEngine={vi.fn()}
        onLaunchPreset={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: /Run TabTrail natively on macOS, Windows, or Linux/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'macOS' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Windows' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Linux' })).toBeInTheDocument();

    const offlineLinks = screen.getAllByRole('link', { name: /Download Offline App \(\.html\)/i });
    expect(offlineLinks).toHaveLength(3);
    for (const link of offlineLinks) {
      expect(link).toHaveAttribute('href', '/TabTrail-offline.html');
    }

    const zipLinks = screen.getAllByRole('link', { name: /Source Archive \(\.zip\)/i });
    expect(zipLinks).toHaveLength(2);
    expect(zipLinks[0]).toHaveAttribute(
      'href',
      'https://github.com/itsmaazdev/TabTrail/archive/refs/heads/main.zip',
    );

    expect(screen.getByRole('link', { name: /Source Tarball \(\.tar\.gz\)/i })).toHaveAttribute(
      'href',
      'https://github.com/itsmaazdev/TabTrail/archive/refs/heads/main.tar.gz',
    );

    expect(screen.getByRole('link', { name: 'maazkhan.pp.ua' })).toHaveAttribute(
      'href',
      'https://maazkhan.pp.ua',
    );
    expect(screen.getByRole('link', { name: 'maazkhanofficial9@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:maazkhanofficial9@gmail.com',
    );
  });

  it('builds valid preset states for all three guided scenarios', () => {
    const truncation = buildPresetState('forward-truncation');
    expect(truncation.state.lastReport.passed).toBe(true);
    expect(truncation.state.actionLog.some((r) => r.truncatedCount === 2)).toBe(true);

    const mruRace = buildPresetState('mru-vs-linear');
    expect(mruRace.state.tabs).toHaveLength(3);
    expect(mruRace.state.mruOrder).not.toEqual(mruRace.state.tabs.map((t) => t.id));

    const stress = buildPresetState('invariant-stress');
    expect(stress.state.lastReport.passed).toBe(false);
    expect(stress.state.lastReport.passedCount).toBe(5);
    expect(stress.inspectorTab).toBe('consistency');
  });
});
