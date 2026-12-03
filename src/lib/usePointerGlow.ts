import type { MouseEvent } from 'react';

/**
 * Updates CSS custom properties (--glow-x, --glow-y) on hovered cards for the
 * Floating Bento Deck radial border glow without triggering React re-renders.
 */
export function handlePointerGlow(event: MouseEvent<HTMLElement>) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--glow-x', `${event.clientX - rect.left}px`);
  el.style.setProperty('--glow-y', `${event.clientY - rect.top}px`);
}
