'use client';

import { useEffect, useRef } from 'react';
import { observeEnter } from '@/components/motion/observeEnter';
import { prefersReducedMotion } from '@/components/motion/useReducedMotion';

const TAGS: Record<string, string> = { es: 'es-AR', en: 'en-US', pt: 'pt-BR' };

/**
 * A number that counts up to its value the first time it is seen (a price, an area), lote P1.3. The portal's light
 * version of `CountUp`: no GSAP, one requestAnimationFrame loop with the expo curve of the motion tokens. Screen readers
 * and the HTML get the final text; the moving digits are aria-hidden. Reduced motion: the final value, still.
 */
export function Tally({
  value,
  locale,
  decimals = 0,
  around = ['', ''],
  ms = 900,
  className = '',
}: {
  value: number;
  locale: string;
  decimals?: number;
  /** The words before and after the number («USD », « m²»). */
  around?: [string, string] | string[];
  ms?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) =>
    new Intl.NumberFormat(TAGS[locale] ?? 'es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);
  const final = `${around[0] ?? ''}${fmt(value)}${around[1] ?? ''}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    // Already on screen when it mounts (a filter brought the card back): no replay.
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) return;
    let raf = 0;
    const show = (n: number) => (el.textContent = `${around[0] ?? ''}${fmt(n)}${around[1] ?? ''}`);
    show(0);
    const stop = observeEnter(el, 'top 92%', () => {
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        const eased = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
        show(value * eased);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    return () => {
      stop();
      cancelAnimationFrame(raf);
      el.textContent = final;
    };
    // fmt and around are derived from the props below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, locale, decimals, ms, final]);

  return (
    <span className={`pp-tally ${className}`}>
      <span className="sr-only">{final}</span>
      <span ref={ref} aria-hidden>
        {final}
      </span>
    </span>
  );
}
