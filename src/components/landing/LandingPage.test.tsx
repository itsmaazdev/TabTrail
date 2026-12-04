// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LandingPage from './LandingPage';
import { buildPresetState, BENTO_FEATURES, GUIDED_PRESETS } from '../../content/landing';

afterEach(cleanup);

describe('LandingPage', () => {
  it('renders hero CTAs, 3 bento cards, and 3 preset scenarios', () => {
    const onLaunchEngine = vi.fn();
    const onLaunchPreset = vi.fn();
    const onChangeTheme = vi.fn();

    render(
      <LandingPage
        theme="precision"
        onChangeTheme={onChangeTheme}
        onLaunchEngine={onLaunchEngine}
        onLaunchPreset={onLaunchPreset}
      />,
    );

    expect(screen.getAllByRole('button', { name: /Launch Engine/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Run Guided Demo/i })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Inspect reducer and Vitest suite on GitHub/i }),
    ).toHaveAttribute('href', 'https://github.com/itsmaazdev/TabTrail');

    // Theme dropdown collapses themes into a single trigger button
    fireEvent.click(screen.getByRole('button', { name: /Color theme: Precision Dark/i }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Swiss Lab/i }));
    expect(onChangeTheme).toHaveBeenCalledWith('swiss');

    for (const feature of BENTO_FEATURES) {
      expect(screen.getByText(feature.title)).toBeInTheDocument();
    }

    for (const preset of GUIDED_PRESETS) {
      expect(screen.getByRole('button', { name: new RegExp(preset.title, 'i') })).toBeInTheDocument();
    }

    fireEvent.click(screen.getAllByRole('button', { name: /Launch Engine/i })[0]);
    expect(onLaunchEngine).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Run Guided Demo/i }));
    expect(onLaunchPreset).toHaveBeenCalledWith('guided-demo');
  });

  it('updates the interactive Hero Preview on Visit, Back, and Cycle MRU', () => {
    render(
      <LandingPage
        theme="precision"
        onChangeTheme={vi.fn()}
        onLaunchEngine={vi.fn()}
        onLaunchPreset={vi.fn()}
      />,
    );

    // Initially seeded at 4 nodes in Tab 1 (about:newtab -> google -> youtube -> github)
    expect(screen.getByText('4 nodes')).toBeInTheDocument();
    const backBtn = screen.getByRole('button', { name: 'Back' });
    const visitBtn = screen.getByRole('button', { name: 'Visit' });
    expect(backBtn).toHaveAttribute('data-guide-active', 'true');
    expect(visitBtn).not.toHaveAttribute('data-guide-active');

    // Back moves cursor, reveals forward ghost badge, and shifts cue to Visit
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

  it('reveals all 6 invariants in the Engineering Proof drawer and links to Vitest suite', () => {
    render(
      <LandingPage
        theme="precision"
        onChangeTheme={vi.fn()}
        onLaunchEngine={vi.fn()}
        onLaunchPreset={vi.fn()}
      />,
    );

    expect(screen.getByText(/Why deterministic state\?/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Inspect Vitest Suite/i }),
    ).toHaveAttribute(
      'href',
      'https://github.com/itsmaazdev/TabTrail/blob/main/src/engine/browserEngine.test.ts',
    );

    const toggle = screen.getByRole('button', { name: /Inspect 6 invariants/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('INV_ACTIVE_TAB_EXISTS')).toBeInTheDocument();
    expect(screen.getByText('INV_ACTION_LOG_MONOTONIC')).toBeInTheDocument();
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
