import { useEffect, useRef } from 'react';

interface FlameCursorProps {
  reducedMotion?: boolean;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], select, label, summary, [type="button"], [type="submit"], [type="reset"]';
const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';

/**
 * Simple, professional site-wide cursor that renders a theme-colored SVG arrow
 * by default and switches to a pointing hand over buttons and links, while
 * preserving the native I-beam inside editable text inputs.
 */
export default function FlameCursor({ reducedMotion = false }: FlameCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<SVGSVGElement>(null);
  const handRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const finePointer = window.matchMedia('(pointer: fine)');
    if (!finePointer.matches) {
      return;
    }

    const root = document.documentElement;
    let active = false;
    let hoveringInteractive = false;
    let hoveringText = false;
    let pressed = false;
    let x = -100;
    let y = -100;

    const setCursorActive = (next: boolean) => {
      if (active === next) return;
      active = next;
      if (next) {
        root.dataset.flameCursor = 'active';
      } else {
        delete root.dataset.flameCursor;
      }
    };

    const renderCursor = () => {
      const el = cursorRef.current;
      const arrow = arrowRef.current;
      const hand = handRef.current;
      if (!el || !arrow || !hand) return;

      if (!active || hoveringText) {
        el.style.opacity = '0';
        return;
      }

      // Hotspot offset: Arrow tip is at (4, 3); Hand fingertip is at (9, 2).
      const hotX = hoveringInteractive ? -9 : -4;
      const hotY = hoveringInteractive ? -2 : -3;
      const scale = pressed ? 0.88 : hoveringInteractive ? 1.05 : 1;

      el.style.opacity = '1';
      el.style.transform = `translate3d(${x + hotX}px, ${y + hotY}px, 0) scale(${scale})`;

      arrow.style.opacity = hoveringInteractive ? '0' : '1';
      arrow.style.transform = hoveringInteractive ? 'scale(0.85)' : 'scale(1)';

      hand.style.opacity = hoveringInteractive ? '1' : '0';
      hand.style.transform = hoveringInteractive ? 'scale(1)' : 'scale(0.85)';
    };

    const syncTargetStates = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        hoveringInteractive = false;
        hoveringText = false;
        return;
      }
      hoveringText = Boolean(target.closest(TEXT_INPUT_SELECTOR));
      hoveringInteractive = !hoveringText && Boolean(target.closest(INTERACTIVE_SELECTOR));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        setCursorActive(false);
        renderCursor();
        return;
      }

      setCursorActive(true);
      x = e.clientX;
      y = e.clientY;
      syncTargetStates(e.target);
      renderCursor();
    };

    const onPointerDown = () => {
      pressed = true;
      renderCursor();
    };

    const onPointerUp = () => {
      pressed = false;
      renderCursor();
    };

    const onPointerLeave = () => {
      setCursorActive(false);
      hoveringInteractive = false;
      hoveringText = false;
      pressed = false;
      renderCursor();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      delete root.dataset.flameCursor;
    };
  }, [reducedMotion]);

  const transition = reducedMotion ? 'none' : 'opacity 120ms ease-out, transform 120ms ease-out';

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999] h-7 w-7 select-none will-change-transform"
      style={{
        opacity: 0,
        transformOrigin: '6px 4px',
        filter: 'drop-shadow(0 2px 5px rgba(34, 24, 43, 0.28))',
      }}
    >
      <svg className="absolute h-0 w-0" aria-hidden="true">
        <defs>
          <linearGradient id="tabtrail-cursor-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-plum, #521e82)" />
            <stop offset="58%" stopColor="var(--color-filament, #6366f1)" />
            <stop offset="100%" stopColor="var(--accent-amber, #e59224)" />
          </linearGradient>
        </defs>
      </svg>

      {/* Default crisp arrow pointer */}
      <svg
        ref={arrowRef}
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        className="absolute left-0 top-0"
        style={{ opacity: 1, transition }}
      >
        <path
          d="M4.2 3.2L19.4 10.6C20.3 11.0 20.1 12.3 19.1 12.6L13.1 14.3L10.3 19.9C9.9 20.8 8.6 20.7 8.3 19.7L4.2 3.2Z"
          fill="url(#tabtrail-cursor-grad)"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>

      {/* Interactive pointing hand */}
      <svg
        ref={handRef}
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        className="absolute left-0 top-0"
        style={{ opacity: 0, transition }}
      >
        <path
          d="M9.5 2.4C10.5 2.4 11.3 3.2 11.3 4.2V9.8C11.7 9.5 12.1 9.4 12.6 9.4C13.4 9.4 14.1 9.9 14.4 10.6C14.8 10.3 15.3 10.2 15.8 10.2C16.6 10.2 17.3 10.7 17.5 11.4C17.9 11.2 18.3 11.1 18.7 11.1C19.7 11.1 20.5 11.9 20.5 12.9V16.6C20.5 19.6 18.1 22 15.1 22H11.6C9.7 22 8.0 21.0 7.0 19.3L4.4 14.9C3.9 14.1 4.1 13.0 4.9 12.5C5.6 12.0 6.6 12.2 7.2 12.9L7.7 13.6V4.2C7.7 3.2 8.5 2.4 9.5 2.4Z"
          fill="url(#tabtrail-cursor-grad)"
          stroke="#FFFFFF"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
