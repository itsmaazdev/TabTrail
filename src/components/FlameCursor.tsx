import { useEffect, useRef } from 'react';

interface FlameCursorProps {
  reducedMotion?: boolean;
}

const HOT = '255, 214, 130';
const CORE = '255, 106, 45';
const EDGE = '255, 45, 85';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], select, label, summary, [type="button"], [type="submit"], [type="reset"]';
const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';

/**
 * Site-wide custom flame cursor derived from the FlameButton ember gradient
 * and 0.15 RAF easing. Activates only on fine-pointer desktop devices and
 * preserves native text I-beam cursors inside editable inputs.
 */
export default function FlameCursor({ reducedMotion = false }: FlameCursorProps) {
  const auraRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);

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

    let targetX = -200;
    let targetY = -200;
    let trailX = -200;
    let trailY = -200;
    let currentOpacity = 0;
    let currentScale = 1;
    let rafId = 0;

    const setCursorActive = (next: boolean) => {
      if (active === next) return;
      active = next;
      if (next) {
        root.dataset.flameCursor = 'active';
      } else {
        delete root.dataset.flameCursor;
      }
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
        return;
      }

      if (!active) {
        trailX = e.clientX;
        trailY = e.clientY;
        setCursorActive(true);
      }

      targetX = e.clientX;
      targetY = e.clientY;
      syncTargetStates(e.target);

      if (pointerRef.current) {
        const tipScale = pressed ? 0.8 : hoveringInteractive ? 1.25 : 1;
        pointerRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(${tipScale})`;
        pointerRef.current.style.opacity = hoveringText ? '0' : '1';
      }
    };

    const onPointerDown = () => {
      pressed = true;
    };

    const onPointerUp = () => {
      pressed = false;
    };

    const onPointerLeave = () => {
      setCursorActive(false);
      hoveringInteractive = false;
      hoveringText = false;
      pressed = false;
      if (pointerRef.current) {
        pointerRef.current.style.opacity = '0';
      }
    };

    const tick = () => {
      const ease = reducedMotion ? 1 : 0.15;
      trailX += (targetX - trailX) * ease;
      trailY += (targetY - trailY) * ease;

      const targetOpacity = !active
        ? 0
        : hoveringText
          ? 0.3
          : hoveringInteractive
            ? 0.45
            : 0.68;
      currentOpacity += (targetOpacity - currentOpacity) * ease;

      const targetScale = pressed ? 0.82 : hoveringInteractive ? 1.32 : 1;
      currentScale += (targetScale - currentScale) * ease;

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${trailX}px, ${trailY}px, 0) scale(${currentScale})`;
        auraRef.current.style.opacity = currentOpacity.toFixed(3);
      }

      if (pointerRef.current && active) {
        const tipScale = pressed ? 0.8 : hoveringInteractive ? 1.25 : 1;
        pointerRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(${tipScale})`;
        pointerRef.current.style.opacity = hoveringText ? '0' : '1';
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      delete root.dataset.flameCursor;
    };
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden select-none"
    >
      {/* Trailing multi-layer ember aura */}
      <div
        ref={auraRef}
        className="absolute left-0 top-0 -ml-[54px] -mt-[54px] h-[108px] w-[108px] will-change-transform"
        style={{ opacity: 0 }}
      >
        <div
          className="absolute inset-[-6px] rounded-full"
          style={{
            background: `radial-gradient(ellipse 65% 65% at 50% 50%,
              rgba(${HOT}, 0.85) 0%,
              rgba(${CORE}, 0.65) 28%,
              rgba(${EDGE}, 0.34) 50%,
              rgba(${EDGE}, 0.08) 68%,
              transparent 80%)`,
            filter: 'blur(7px) saturate(1.4)',
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[68px] w-[68px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: `radial-gradient(50% 50% at 50% 50%, #FFFFF5 3.5%, rgba(${CORE}, 0.85) 26.5%, #FFDA9F 37.5%, rgba(${CORE}, 0.35) 49%, rgba(${EDGE}, 0) 92.5%)`,
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[54px] w-[88px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            filter: 'blur(5px)',
            background:
              'radial-gradient(43.3% 44.23% at 50% 49.51%, rgba(255,255,247,0.75) 29%, rgba(255,250,205,0.55) 48.5%, rgba(244,210,191,0.35) 60.71%, rgba(214,211,210,0) 100%)',
          }}
        />
      </div>

      {/* Exact-position flame pointer tip */}
      <div
        ref={pointerRef}
        className="absolute left-0 top-0 -ml-[7px] -mt-[7px] h-[14px] w-[14px] rounded-full will-change-transform"
        style={{
          opacity: 0,
          background: `radial-gradient(circle at 40% 40%, #FFFFF5 0%, rgb(${HOT}) 42%, rgb(${CORE}) 82%, rgb(${EDGE}) 100%)`,
          border: '1.5px solid #5a250a',
          boxShadow: `0 0 10px rgba(${CORE}, 0.75), 0 0 2px rgba(255, 255, 245, 0.9)`,
          transition: 'opacity 150ms ease-out',
        }}
      />
    </div>
  );
}
