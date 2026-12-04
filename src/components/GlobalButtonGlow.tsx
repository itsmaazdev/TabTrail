import { useEffect, useRef } from 'react';

interface GlobalButtonGlowProps {
  reducedMotion?: boolean;
  duration?: number;
  colors?: [string, string];
}

// Motion, measured from the reference at 30 fps: 163 frames per loop.
const FRAMES = 163;

// prettier-ignore
const TRACKS = {
  white: [[0, 10], [12, 15], [20, 33], [30, 87], [40, 166], [48, 206], [56, 274], [62, 351], [66, 363], [70, 381],
          [80, 513], [88, 567], [96, 630], [104, 689], [110, 707], [124, 716], [140, 722], [152, 727]],
  lead: [[0, 89], [16, 91], [24, 88], [32, 76], [40, 64], [48, 60], [56, 56], [64, 49], [72, 47], [80, 46], [88, 38],
         [96, 26], [110, 30], [140, 42], [148, 46], [152, 62], [156, 80], [160, 90]],
  tint: [[0, 1], [30, 1], [50, 0.85], [54, 0.7], [57, 0.9], [62, 0.5], [68, 0.45], [76, 0.7], [84, 0.22], [94, 0.1],
         [100, 0], [142, 0], [148, 0.3], [154, 0.75], [160, 1]],
  bright: [[0, 0], [14, 0.05], [24, 0.5], [36, 1], [140, 1], [150, 0.6], [158, 0.15], [162, 0]],
} satisfies Record<string, number[][]>;

// prettier-ignore
const REST = [
  [0, 1, 0, 0], [0.165, 1, 0, 0], [0.22, 0.8, 0.15, 0], [0.27, 0.62, 0.18, 0], [0.32, 0.48, 0.15, 0.05],
  [0.37, 0.38, 0.15, 0.07], [0.42, 0.28, 0.2, 0.1], [0.47, 0.2, 0.2, 0.1], [0.52, 0.15, 0.2, 0.08],
  [0.62, 0.1, 0.2, 0.05], [0.72, 0.07, 0.17, 0.03], [0.87, 0.03, 0.15, 0.02], [1.03, 0, 0.14, 0.01],
  [1.2, 0, 0.08, 0], [1.32, 0, 0, 0],
];

// prettier-ignore
const BRIGHT = [
  [0, 1.2, 0, 0], [0.31, 1.2, 0, 0], [0.37, 0.85, 0.05, 0.2], [0.42, 0.55, 0.05, 0.45], [0.47, 0.32, 0.15, 0.5],
  [0.52, 0.18, 0.3, 0.45], [0.57, 0.1, 0.4, 0.35], [0.62, 0.06, 0.55, 0.2], [0.67, 0.05, 0.45, 0.12],
  [0.72, 0.06, 0.25, 0.08], [0.77, 0.08, 0.1, 0.03], [0.82, 0.06, 0.07, 0.02], [0.88, 0.04, 0.05, 0],
  [0.99, 0.015, 0.01, 0], [1.07, 0, 0, 0],
];

// prettier-ignore
const TINT = [
  [-1.1, 0, 0, 0], [-0.96, 0, 0.27, 0], [-0.83, 0, 0.6, 0], [-0.69, 0, 0.95, 0], [-0.56, 0, 1, 0],
  [-0.43, 0, 1, 0.12], [-0.36, 0, 0.9, 0.3], [-0.3, 0, 0.5, 0.6], [-0.23, 0, 0.3, 0.8], [-0.165, 0.03, 0.05, 1],
  [0.23, 0.03, 0.05, 1], [0.3, 0, 0.15, 0.8], [0.36, 0, 0.3, 0.6], [0.43, 0, 0.45, 0.35], [0.5, 0, 0.55, 0.22],
  [0.56, 0, 0.45, 0.18], [0.69, 0, 0.37, 0.17], [0.83, 0, 0.33, 0.15], [0.96, 0, 0.17, 0.15], [1.09, 0, 0.17, 0.1],
  [1.36, 0, 0.12, 0.07], [1.62, 0, 0.07, 0.04], [2.15, 0, 0, 0],
];

const HOVER_START = 8;

function periodic(points: number[][], lap = 0) {
  const p = [
    ...points.slice(-2).map(([x, y]) => [x - FRAMES, y - lap]),
    ...points,
    ...points.slice(0, 2).map(([x, y]) => [x + FRAMES, y + lap]),
  ];
  const n = p.length;
  const h = p.slice(0, -1).map((q, i) => p[i + 1][0] - q[0]);
  const d = p.slice(0, -1).map((q, i) => (p[i + 1][1] - q[1]) / h[i]);
  const m = p.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    if (d[i - 1] * d[i] <= 0) return 0;
    return (
      (3 * (h[i - 1] + h[i])) /
      ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    );
  });
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && p[i + 1][0] <= x) i++;
    const t = (x - p[i][0]) / h[i];
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * p[i][1] +
      (t3 - 2 * t2 + t) * h[i] * m[i] +
      (-2 * t3 + 3 * t2) * p[i + 1][1] +
      (t3 - t2) * h[i] * m[i + 1]
    );
  };
}

const CURVES = {
  white: periodic(TRACKS.white, 720),
  lead: periodic(TRACKS.lead),
  tint: periodic(TRACKS.tint),
  bright: periodic(TRACKS.bright),
};

function light(table: number[][], d: number, out: number[], k: number) {
  if (d <= table[0][0] || d >= table[table.length - 1][0]) return;
  let i = 1;
  while (table[i][0] < d) i++;
  const a = table[i - 1];
  const b = table[i];
  const t = (d - a[0]) / (b[0] - a[0]);
  for (let c = 1; c < 4; c++) out[c - 1] += k * (a[c] + (b[c] - a[c]) * t);
}

function pill(w: number, h: number) {
  const r = h / 2;
  const L = Math.max(w - h, 0);
  const P = 2 * L + 2 * Math.PI * r;

  function point(s: number): [number, number] {
    s = ((s % P) + P) % P;
    if (s < L / 2) return [s, -r];
    s -= L / 2;
    if (s < Math.PI * r) return [L / 2 + r * Math.sin(s / r), -r * Math.cos(s / r)];
    s -= Math.PI * r;
    if (s < L) return [L / 2 - s, r];
    s -= L;
    if (s < Math.PI * r) return [-L / 2 - r * Math.sin(s / r), r * Math.cos(s / r)];
    return [-L / 2 + s - Math.PI * r, -r];
  }

  function along(deg: number) {
    const lap = Math.floor(deg / 360);
    const th = ((deg - lap * 360) * Math.PI) / 180;
    const dx = Math.sin(th);
    const dy = -Math.cos(th);
    const t = Math.abs(dy) > 1e-9 ? r / Math.abs(dy) : Infinity;
    let s: number;
    if (Math.abs(t * dx) <= L / 2) {
      const x = t * dx;
      s = dy < 0 ? (x >= 0 ? x : P + x) : L / 2 + Math.PI * r + (L / 2 - x);
    } else {
      const ox = dx > 0 ? L / 2 : -L / 2;
      const k = dx * ox;
      const u = k + Math.sqrt(Math.max(0, k * k - ox * ox + r * r));
      const px = u * dx - ox;
      const py = u * dy;
      s =
        dx > 0
          ? L / 2 + r * Math.atan2(px, -py)
          : 1.5 * L + Math.PI * r + r * Math.atan2(-px, py);
    }
    return s + lap * P;
  }

  return { P, point, along };
}

function hex(c: string, fallback: number[]) {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(c.trim());
  if (!m) return fallback;
  const v = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
}

function shape(rim: ReturnType<typeof pill>, h: number, f: number, which: 0 | 1) {
  const deg = (t: number) => CURVES.white(t) + (which ? CURVES.lead(t) : 0);
  const a = deg(f);
  const v = Math.abs(rim.along(deg(f + 0.5)) - rim.along(deg(f - 0.5))) / h;
  const ends = 0.65 + 0.35 * Math.abs(Math.cos((a * Math.PI) / 180));
  return { s: rim.along(a), scale: ends * (1 + 1.6 * v), gain: 1 / (1 + (v / 0.5) ** 4) };
}

function paint(
  rim: ReturnType<typeof pill>,
  h: number,
  f: number,
  blue: number[],
  magenta: number[],
) {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const bright = clamp(CURVES.bright(f));
  const tint = clamp(CURVES.tint(f));
  const A = shape(rim, h, f, 0);
  const B = shape(rim, h, f, 1);
  const n = Math.ceil(rim.P / (h / 20));
  const wrap = (d: number) => ((((d + rim.P / 2) % rim.P) + rim.P) % rim.P) - rim.P / 2;
  const colors: string[] = [];
  const lit: boolean[] = [];
  const deg: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * rim.P;
    const [x, y] = rim.point(s);
    deg.push(i === n ? 360 : ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360);
    const c = [0, 0, 0];
    const dA = Math.abs(wrap(s - A.s)) / (h * A.scale);
    light(REST, dA, c, (1 - bright) * A.gain);
    light(BRIGHT, dA, c, bright * A.gain);
    light(TINT, wrap(s - B.s) / (h * B.scale), c, tint * B.gain);
    const rgb = [0, 1, 2].map((k) =>
      Math.min(255, 255 * c[0] + blue[k] * c[1] + magenta[k] * c[2]),
    );
    const a = Math.max(...rgb) / 255;
    lit.push(a > 0.004);
    colors.push(
      a > 0.004
        ? `rgb(${rgb.map((v) => Math.round(v / a)).join(' ')} / ${a.toFixed(3)})`
        : 'transparent',
    );
  }
  const stops: string[] = [];
  for (let i = 0; i <= n; i++) {
    if (i === 0 || i === n || lit[i] || lit[i - 1] || lit[i + 1]) {
      stops.push(`${colors[i]} ${deg[i].toFixed(2)}deg`);
    }
  }
  return `conic-gradient(${stops.join(',')})`;
}

const BUTTON_SELECTOR =
  'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), a[class*="rounded-full"][class*="px-"]';

function findGlowTarget(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const el = node.closest(BUTTON_SELECTOR);
  if (!(el instanceof HTMLElement)) return null;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return null;
  return el;
}

/**
 * Applies the Louis Studios sweeping conic-gradient rim glow to every button
 * across the entire website on hover or keyboard focus, without modifying any
 * button's layout, text, or base styling.
 */
export default function GlobalButtonGlow({
  reducedMotion = false,
  duration = 5.4,
  colors = ['#3b2cff', '#f050ff'],
}: GlobalButtonGlowProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [blueHex, magentaHex] = colors;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const tints = [hex(blueHex, [59, 44, 255]), hex(magentaHex, [240, 80, 255])];
    const fps = FRAMES / Math.max(duration, 0.5);
    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let activeEl: HTMLElement | null = null;
    let rim = pill(1, 1);
    let h = 1;
    let frame = 0;
    let from = 0;
    let start = 0;
    let raf = 0;
    let stopAt = Infinity;
    let ro: ResizeObserver | null = null;

    const syncBounds = () => {
      const overlay = overlayRef.current;
      if (!overlay || !activeEl || !activeEl.isConnected) return false;
      const rect = activeEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;

      const cs = window.getComputedStyle(activeEl);
      overlay.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
      overlay.style.width = `${rect.width}px`;
      overlay.style.height = `${rect.height}px`;
      overlay.style.borderRadius = cs.borderRadius || '9999px';
      overlay.style.fontSize = cs.fontSize || '14px';

      h = Math.max(rect.height, 1);
      rim = pill(Math.max(rect.width, 1), h);
      return true;
    };

    const hideOverlay = () => {
      const overlay = overlayRef.current;
      if (overlay) {
        overlay.style.opacity = '0';
      }
    };

    const showOverlay = () => {
      const overlay = overlayRef.current;
      if (overlay) {
        overlay.style.opacity = '1';
      }
    };

    const draw = () => {
      const overlay = overlayRef.current;
      if (!overlay) return;
      overlay.style.setProperty('--glow-arcs', paint(rim, h, frame % FRAMES, tints[0], tints[1]));
    };

    function tick(now: number) {
      raf = 0;
      if (!activeEl || !activeEl.isConnected) {
        activeEl = null;
        stopAt = Infinity;
        hideOverlay();
        return;
      }

      syncBounds();
      frame = from + (now - start) * 0.001 * fps;
      if (frame >= stopAt) {
        frame = 0;
        stopAt = Infinity;
        activeEl = null;
        hideOverlay();
        return;
      }
      draw();
      raf = requestAnimationFrame(tick);
    }

    function sync() {
      const still = reducedMotion || Boolean(motionQuery?.matches);
      const shouldPlay = !still && Boolean(activeEl) && (activeEl!.matches(':hover') || activeEl!.matches(':focus-visible') || stopAt < Infinity);

      if (still && activeEl) {
        frame = HOVER_START;
        syncBounds();
        showOverlay();
        draw();
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        return;
      }

      if (shouldPlay && !raf) {
        from = frame;
        start = performance.now();
        raf = requestAnimationFrame(tick);
      }
      if (!shouldPlay && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (!raf && activeEl) {
        draw();
      }
    }

    const activate = (el: HTMLElement) => {
      if (activeEl !== el) {
        ro?.disconnect();
        activeEl = el;
        frame = HOVER_START;
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver(() => {
            if (syncBounds() && !raf) draw();
          });
          ro.observe(el);
        }
      } else if (frame % FRAMES === 0) {
        frame = HOVER_START;
      }
      stopAt = Infinity;
      if (syncBounds()) {
        showOverlay();
        sync();
      }
    };

    const deactivate = (el: HTMLElement) => {
      if (activeEl !== el) return;
      const stillActive = el.matches(':hover') || el.matches(':focus-visible');
      if (stillActive) return;

      if (reducedMotion || motionQuery?.matches) {
        activeEl = null;
        hideOverlay();
        return;
      }

      if (raf) {
        stopAt = Math.ceil(frame / FRAMES) * FRAMES;
        sync();
      } else {
        activeEl = null;
        hideOverlay();
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      const target = findGlowTarget(e.target);
      if (target) {
        activate(target);
      }
    };

    const onPointerOut = (e: PointerEvent) => {
      const fromEl = findGlowTarget(e.target);
      const toEl = findGlowTarget(e.relatedTarget);
      if (fromEl && fromEl !== toEl) {
        deactivate(fromEl);
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      const target = findGlowTarget(e.target);
      if (target && target.matches(':focus-visible')) {
        activate(target);
      }
    };

    const onFocusOut = (e: FocusEvent) => {
      const target = findGlowTarget(e.target);
      if (target) {
        deactivate(target);
      }
    };

    const onScrollOrResize = () => {
      if (activeEl) {
        if (!syncBounds()) {
          activeEl = null;
          hideOverlay();
        }
      }
    };

    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    document.addEventListener('focusin', onFocusIn, { passive: true });
    document.addEventListener('focusout', onFocusOut, { passive: true });
    window.addEventListener('scroll', onScrollOrResize, { capture: true, passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    motionQuery?.addEventListener('change', sync);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('scroll', onScrollOrResize, { capture: true });
      window.removeEventListener('resize', onScrollOrResize);
      motionQuery?.removeEventListener('change', sync);
    };
  }, [reducedMotion, duration, blueHex, magentaHex]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="glow-btn-overlay pointer-events-none fixed left-0 top-0 z-[9998]"
      style={{ opacity: 0 }}
    >
      <span className="glow-fx" data-layer="haze" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-fx" data-layer="bloom" aria-hidden="true">
        <span className="glow-ring" />
      </span>
      <span className="glow-fx" aria-hidden="true">
        <span className="glow-ring" />
      </span>
    </div>
  );
}
