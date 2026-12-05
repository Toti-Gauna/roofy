import type { Ref } from 'react';
import { DECK, OPENINGS, POOL, ROOMS, WALLS, type RoomId } from '@/lib/tour360/house';

const VIEW = { x: -2.4, z: -11.4, w: 15.8, h: 21.4 };

/** Wall segments without their openings, for drawing. */
function wallRuns(): { x1: number; y1: number; x2: number; y2: number }[] {
  return WALLS.flatMap((w) => {
    const holes = OPENINGS.filter((o) => o.axis === w.axis && o.at === w.at).sort((a, b) => a.from - b.from);
    const runs: [number, number][] = [];
    let cursor = w.from;
    for (const o of holes) {
      if (o.from > cursor) runs.push([cursor, o.from]);
      cursor = Math.max(cursor, o.to);
    }
    if (w.to > cursor) runs.push([cursor, w.to]);
    return runs.map(([a, b]) => (w.axis === 'x' ? { x1: a, y1: w.at, x2: b, y2: w.at } : { x1: w.at, y1: a, x2: w.at, y2: b }));
  });
}

const RUNS = wallRuns();
const WINDOWS = OPENINGS.filter((o) => o.kind === 'window').map((o) =>
  o.axis === 'x' ? { x1: o.from, y1: o.at, x2: o.to, y2: o.at } : { x1: o.at, y1: o.from, x2: o.at, y2: o.to },
);

/**
 * Casa Aurora seen from above, drawn from the same data as the 3D house (lib/tour360/house.ts): rooms, walls with their
 * gaps, windows, the deck and the pool. The marker (where the visitor stands and where they look) is moved by the viewer
 * itself, frame by frame, through `markerRef` (`translate(x z) rotate(yaw)`), so React does not re-render 60 times a second.
 * Decorative for assistive technology: the room list next to it is the accessible way to move.
 */
export function FloorPlan({ room, markerRef, onPick, className }: { room: RoomId; markerRef?: Ref<SVGGElement>; onPick?: (room: RoomId) => void; className?: string }) {
  return (
    <svg viewBox={`${VIEW.x} ${VIEW.z} ${VIEW.w} ${VIEW.h}`} className={className} aria-hidden focusable="false">
      {ROOMS.map((r) => (
        <rect
          key={r.id}
          x={r.x0}
          y={r.z0}
          width={r.x1 - r.x0}
          height={r.z1 - r.z0}
          className={`t360-plan-room${r.interior ? '' : ' is-out'}${r.id === room ? ' is-here' : ''}`}
          onClick={onPick ? () => onPick(r.id) : undefined}
        />
      ))}
      <rect x={DECK.x0} y={DECK.z0} width={DECK.x1 - DECK.x0} height={DECK.z1 - DECK.z0} className="t360-plan-deck" />
      <rect x={POOL.x0} y={POOL.z0} width={POOL.x1 - POOL.x0} height={POOL.z1 - POOL.z0} rx={0.15} className="t360-plan-pool" />
      {RUNS.map((l, i) => (
        <line key={i} {...l} className="t360-plan-wall" />
      ))}
      {WINDOWS.map((l, i) => (
        <line key={i} {...l} className="t360-plan-window" />
      ))}
      <g ref={markerRef} className="t360-plan-marker">
        <path d="M0 0 L-1.9 -3.3 A3.8 3.8 0 0 1 1.9 -3.3 Z" className="t360-plan-cone" />
        <circle r={0.42} className="t360-plan-dot" />
      </g>
    </svg>
  );
}
