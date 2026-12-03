// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import NavigationBar from './NavigationBar';

afterEach(cleanup);

function renderBar(overrides: Partial<Parameters<typeof NavigationBar>[0]> = {}) {
  const handlers = {
    onVisit: vi.fn(),
    onBack: vi.fn(),
    onForward: vi.fn(),
    onReload: vi.fn(),
    onCycle: vi.fn(),
    onOpenTab: vi.fn(),
  };
  render(
    <NavigationBar
      canGoBack
      canGoForward={false}
      currentUrl="about:newtab"
      onVisit={handlers.onVisit}
      onBack={handlers.onBack}
      onForward={handlers.onForward}
      onReload={handlers.onReload}
      onCycle={handlers.onCycle}
      onOpenTab={handlers.onOpenTab}
      {...overrides}
    />,
  );
  return handlers;
}

describe('NavigationBar', () => {
  it('submits the typed address', () => {
    const handlers = renderBar();
    const input = screen.getByLabelText('Address bar');

    expect(input).toHaveValue('about:newtab');
    fireEvent.change(input, { target: { value: 'github.com' } });

    const form = input.closest('form');
    expect(form).not.toBeNull();
    if (!form) throw new Error('Address bar form is missing');
    fireEvent.submit(form);

    expect(handlers.onVisit).toHaveBeenCalledWith('github.com');
  });

  it('routes navigation and cycle controls', () => {
    const handlers = renderBar();

    fireEvent.click(screen.getByLabelText('Back'));
    expect(handlers.onBack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText('Next tab'));
    expect(handlers.onCycle).toHaveBeenCalledWith('NEXT', 'LINEAR');
  });
});
