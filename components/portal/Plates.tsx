'use client';

import { useEffect, useRef } from 'react';

export type PlateKind = 'tour' | 'model' | 'plan' | 'walk';

/** The plan's walls, in the order they draw: path, where each starts (x, y), and the scale it grows from. */
const WALLS: [string, number, number, number, number][] = [
  ['M7 7h18', 7, 7, 0, 1],
  ['M25 7v18', 25, 7, 1, 0],
  ['M25 25H7', 25, 25, 0, 1],
  ['M7 25V7', 7, 25, 1, 0],
  ['M16 7v7', 16, 7, 1, 0],
  ['M7 16h6', 7, 16, 0, 1],
  ['M25 16h-6', 25, 16, 0, 1],
];

/**
 * Sets `data-run` on the element while it is on screen and the tab is visible, so its CSS loops play only then
 * (docs/portal-arte.md §3, rule 1). One observer per element is enough here: a handful per page.
 */
export function useRunWhileSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = false;
    const sync = () => el.toggleAttribute('data-run', seen && document.visibilityState === 'visible');
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  return ref;
}

/**
 * A mini plate: a tiny drawing of what every listing brings, with its own short loop (portal.css, `.pp-plate`).
 * 360°: the eye turns in the room; model: the roof lifts off the box; plan: the walls draw themselves; walk: a dot
 * walks a line across the plan. Decorative: the name is always written beside it. Loops run only inside a
 * `[data-run]` container (`useRunWhileSeen`) and never with reduced motion.
 */
export function Plate({ kind, size = 32 }: { kind: PlateKind; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden className="pp-plate" data-kind={kind}>
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="8" className="pp-plate-tile" />
      {kind === 'tour' ? (
        <g>
          <circle cx="16" cy="16" r="9" className="pp-plate-faint" strokeDasharray="1.5 2.6" />
          <circle cx="16" cy="16" r="2.2" className="pp-plate-fill" />
          <g className="pp-plate-orbit">
            <path d="M16 7a9 9 0 0 1 7.8 4.5" />
            <path d="m24.6 8.6-.8 2.9-2.9-.6" />
          </g>
        </g>
      ) : kind === 'model' ? (
        <g>
          <path d="M8.5 15.5v8.5h15v-8.5" />
          <path d="M13.5 24v-4.5h5V24" className="pp-plate-faint" />
          <path d="M6.5 15.5 16 8l9.5 7.5" className="pp-plate-roof" />
        </g>
      ) : kind === 'plan' ? (
        <g>
          <rect x="7" y="7" width="18" height="18" rx="1" className="pp-plate-faint" />
          {WALLS.map(([d, ox, oy, sx, sy], i) => (
            <path key={d} d={d} className="pp-plate-wall" style={{ transformOrigin: `${ox}px ${oy}px`, ['--s0' as string]: `${sx} ${sy}`, ['--w' as string]: i }} />
          ))}
        </g>
      ) : (
        <g>
          <rect x="7" y="7" width="18" height="18" rx="1" className="pp-plate-faint" />
          <path d="M10.5 21.5h5v-11h6" strokeDasharray="1.4 2" className="pp-plate-faint-strong" />
          <circle cx="10.5" cy="21.5" r="2" className="pp-plate-fill pp-plate-walker" />
        </g>
      )}
    </svg>
  );
}

/** A list whose plates loop while it is seen: `useRunWhileSeen` as a wrapper, for server components. */
export function PlateRun({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRunWhileSeen<HTMLUListElement>();
  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}
