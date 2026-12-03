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

    fireEvent.click(screen.getByRole('button', { name: /Swiss Lab/i }));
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

    // Back moves cursor and reveals forward ghost badge
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('fwd')).toBeInTheDocument();

    // Visit from back state prunes forward branch and reports truncation
    fireEvent.click(screen.getByRole('button', { name: 'Visit' }));
    expect(screen.getByText(/−1 fwd pruned/i)).toBeInTheDocument();

    // Cycle MRU switches active tab from Tab 1 to Tab 3
    fireEvent.click(screen.getByRole('button', { name: 'Cycle MRU' }));
    expect(screen.getByText('1 node')).toBeInTheDocument();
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
