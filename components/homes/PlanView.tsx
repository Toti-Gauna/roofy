import type { ReactNode, Ref } from 'react';
import { coreBounds, innerSize, itemRect, openingsOn, toWorld, walls, WALL_T, type Home, type Item, type Rect } from '@/lib/homes/model';

/**
 * A home's floor plan, drawn from the same data as its 3D model (lib/homes), so both always agree. Units are meters
 * (x → x, z → y; north is up). Three sizes:
 * - `full`: the architectural plan of a listing (walls, windows, doors with their swing, furniture, each room's name,
 *   area and size, the overall dimensions, north);
 * - `mini`: the tour's corner plan (rooms, walls, the visitor's marker moved through `markerRef`);
 * - `card`: the listing card's thumbnail (rooms, walls, furniture).
 * No hooks: it renders on the server (the listing page) and inside the viewer. Overlays (a drawn walk) come as children.
 */

export type PlanVariant = 'full' | 'mini' | 'card';

export interface PlanLabel {
  name: string;
  /** «18,4 m²». */
  area?: string;
  /** «4,4 × 4,2 m». */
  size?: string;
}

const h = WALL_T / 2;

/** What the plan frames: the home, its gallery, balcony or patio, and the pool and viewpoints near it. */
export function planBox(home: Home, variant: PlanVariant): Rect {
  const c = coreBounds(home);
  const pad = variant === 'card' ? 0.5 : variant === 'full' ? 1.6 : 1.0;
  if (variant === 'card') return { x0: c.x0 - pad, z0: c.z0 - pad, x1: c.x1 + pad, z1: c.z1 + pad };
  const xs = [c.x0, c.x1, ...home.viewpoints.map((v) => v.x), ...home.walk.map((p) => p[0])];
  const zs = [c.z0, c.z1, ...home.viewpoints.map((v) => v.z), ...home.walk.map((p) => p[1])];
  if (home.site.kind === 'garden') {
    for (const r of [home.site.pool, home.site.deck]) {
      if (!r) continue;
      xs.push(r.x0, r.x1);
      zs.push(r.z0, r.z1);
    }
  }
  return { x0: Math.min(...xs) - pad, z0: Math.min(...zs) - pad, x1: Math.max(...xs) + pad, z1: Math.max(...zs) + pad };
}

/** The solid wall pieces, the windows and the doors, for drawing. */
function wallParts(home: Home) {
  const solid: Rect[] = [];
  const glass: { x1: number; y1: number; x2: number; y2: number; r: Rect }[] = [];
  const doors: { leaf: [number, number, number, number]; arc: string }[] = [];
  const rect = (axis: 'x' | 'z', at: number, a: number, b: number): Rect =>
    axis === 'x' ? { x0: a, z0: at - h, x1: b, z1: at + h } : { x0: at - h, z0: a, x1: at + h, z1: b };
  for (const w of walls(home)) {
    let cursor = w.from - h;
    for (const o of openingsOn(home, w)) {
      if (o.from > cursor) solid.push(rect(w.axis, w.at, cursor, o.from));
      cursor = Math.max(cursor, o.to);
      if (o.kind === 'window') {
        const r = rect(w.axis, w.at, o.from, o.to);
        glass.push(w.axis === 'x' ? { x1: o.from, y1: w.at, x2: o.to, y2: w.at, r } : { x1: w.at, y1: o.from, x2: w.at, y2: o.to, r });
      } else if (o.kind === 'door') {
        const L = o.to - o.from;
        const s = o.swing === '-' ? -1 : 1;
        const hinge = o.hinge === 'to' ? o.to : o.from;
        const other = o.hinge === 'to' ? o.from : o.to;
        const H: [number, number] = w.axis === 'x' ? [hinge, w.at] : [w.at, hinge];
        const E: [number, number] = w.axis === 'x' ? [hinge, w.at + s * L] : [w.at + s * L, hinge];
        const K: [number, number] = w.axis === 'x' ? [other, w.at] : [w.at, other];
        const cross = (E[0] - H[0]) * (K[1] - H[1]) - (E[1] - H[1]) * (K[0] - H[0]);
        doors.push({ leaf: [H[0], H[1], E[0], E[1]], arc: `M${E[0]} ${E[1]} A${L} ${L} 0 0 ${cross > 0 ? 1 : 0} ${K[0]} ${K[1]}` });
      }
    }
    if (w.to + h > cursor) solid.push(rect(w.axis, w.at, cursor, w.to + h));
  }
  return { solid, glass, doors };
}

/** A sub-rectangle of an item, in its local frame (x across its width, z toward its front), as a world rect. */
function local(it: Item, lx0: number, lz0: number, lx1: number, lz1: number): Rect {
  const [ax, az] = toWorld(it, lx0, lz0);
  const [bx, bz] = toWorld(it, lx1, lz1);
  return { x0: Math.min(ax, bx), z0: Math.min(az, bz), x1: Math.max(ax, bx), z1: Math.max(az, bz) };
}

const R = ({ r, className, rx }: { r: Rect; className: string; rx?: number }) => (
  <rect x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} rx={rx} className={className} />
);

function Furniture({ it }: { it: Item }) {
  const w = it.w / 2, d = it.d / 2;
  const box = itemRect(it);
  const c = (lx: number, lz: number) => toWorld(it, lx, lz);
  switch (it.type) {
    case 'pendant':
    case 'art':
    case 'uppers':
    case 'floorLamp':
      return null;
    case 'rug':
      return <R r={box} className="hp-rug" />;
    case 'plant':
    case 'planter': {
      const [x, z] = c(0, 0);
      return <circle cx={x} cy={z} r={Math.min(it.w, it.d) / 2 + 0.05} className="hp-plant" />;
    }
    case 'bedDouble':
    case 'bedSingle':
      return (
        <g>
          <R r={box} className="hp-item" rx={0.04} />
          {it.type === 'bedDouble' ? (
            <>
              <R r={local(it, -w + 0.12, -d + 0.1, -0.06, -d + 0.48)} className="hp-line" rx={0.06} />
              <R r={local(it, 0.06, -d + 0.1, w - 0.12, -d + 0.48)} className="hp-line" rx={0.06} />
            </>
          ) : (
            <R r={local(it, -w + 0.12, -d + 0.1, w - 0.12, -d + 0.48)} className="hp-line" rx={0.06} />
          )}
          <R r={local(it, -w, -d + it.d * 0.33, w, d)} className="hp-line" />
        </g>
      );
    case 'sofa':
      return (
        <g>
          <R r={box} className="hp-item" rx={0.06} />
          <R r={local(it, -w + 0.2, -d + 0.28, w - 0.2, d)} className="hp-line" rx={0.04} />
        </g>
      );
    case 'armchair':
      return (
        <g>
          <R r={box} className="hp-item" rx={0.06} />
          <R r={local(it, -w + 0.12, -d + 0.2, w - 0.12, d)} className="hp-line" rx={0.03} />
        </g>
      );
    case 'dining':
    case 'outdoorDining': {
      const n = Math.max(1, Math.round((it.w - 0.2) / 0.75));
      const back = it.type === 'dining' ? 0.25 : 0.3;
      const chairs = [];
      for (let i = 0; i < n; i++) {
        const x = -w + (it.w / n) * (i + 0.5);
        chairs.push(local(it, x - 0.2, -d - back - 0.19, x + 0.2, -d - back + 0.19), local(it, x - 0.2, d + back - 0.19, x + 0.2, d + back + 0.19));
      }
      return (
        <g>
          {chairs.map((r, i) => (
            <R key={i} r={r} className="hp-item" rx={0.05} />
          ))}
          <R r={box} className="hp-item" rx={0.03} />
        </g>
      );
    }
    case 'kitchenRun': {
      const parts: ReactNode[] = [<R key="b" r={box} className="hp-item" />];
      if (it.sink !== undefined) parts.push(<R key="s" r={local(it, -w + it.sink - 0.33, -0.18, -w + it.sink + 0.33, 0.18)} className="hp-line" rx={0.05} />);
      if (it.cooktop !== undefined) {
        for (const [dx, dz] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.12], [0.14, 0.12]]) {
          const [x, z] = c(-w + it.cooktop + dx, dz);
          parts.push(<circle key={`${dx}${dz}`} cx={x} cy={z} r={0.085} className="hp-line" />);
        }
      }
      return <g>{parts}</g>;
    }
    case 'island':
      return <R r={box} className="hp-item" />;
    case 'toilet': {
      const [x, z] = c(0, d - 0.21);
      return (
        <g>
          <R r={local(it, -0.19, -d, 0.19, -d + 0.18)} className="hp-item" rx={0.03} />
          <ellipse cx={x} cy={z} rx={it.face === 'N' || it.face === 'S' ? 0.18 : 0.21} ry={it.face === 'N' || it.face === 'S' ? 0.21 : 0.18} className="hp-item" />
        </g>
      );
    }
    case 'vanity': {
      const [x, z] = c(0, 0.02);
      return (
        <g>
          <R r={box} className="hp-item" />
          <ellipse cx={x} cy={z} rx={it.face === 'N' || it.face === 'S' ? 0.24 : 0.15} ry={it.face === 'N' || it.face === 'S' ? 0.15 : 0.24} className="hp-line" />
        </g>
      );
    }
    case 'shower':
      return (
        <g>
          <R r={box} className="hp-wet" />
          <line x1={box.x0} y1={box.z0} x2={box.x1} y2={box.z1} className="hp-line" />
          <line x1={box.x1} y1={box.z0} x2={box.x0} y2={box.z1} className="hp-line" />
        </g>
      );
    case 'tub':
      return (
        <g>
          <R r={box} className="hp-item" rx={0.04} />
          <R r={local(it, -w + 0.08, -d + 0.08, w - 0.08, d - 0.08)} className="hp-wet" rx={0.2} />
        </g>
      );
    case 'wardrobe': {
      const [ax, az] = c(-w, 0);
      const [bx, bz] = c(w, 0);
      return (
        <g>
          <R r={box} className="hp-item" />
          <line x1={ax} y1={az} x2={bx} y2={bz} className="hp-dash" />
        </g>
      );
    }
    case 'bbq':
      return (
        <g>
          <R r={box} className="hp-item" />
          <R r={local(it, -w + 0.12, -d + 0.12, w - 0.12, d)} className="hp-line" />
        </g>
      );
    default:
      return <R r={box} className="hp-item" rx={0.03} />;
  }
}

export function PlanView({
  home,
  variant,
  labels,
  here,
  onPick,
  markerRef,
  className,
  title,
  dims,
  children,
  svgRef,
}: {
  home: Home;
  variant: PlanVariant;
  /** Per room: what the full plan writes in it. */
  labels?: Record<string, PlanLabel>;
  /** The room the visitor is in (mini). */
  here?: string;
  onPick?: (room: string) => void;
  markerRef?: Ref<SVGGElement>;
  className?: string;
  /** The full plan's accessible name; without it the plan is decorative. */
  title?: string;
  /** The full plan's overall dimension texts. */
  dims?: { width: string; depth: string };
  children?: ReactNode;
  svgRef?: Ref<SVGSVGElement>;
}) {
  const box = planBox(home, variant);
  const core = coreBounds(home);
  const { solid, glass, doors } = wallParts(home);
  const site = home.site;
  const detailed = variant !== 'mini';

  return (
    <svg
      ref={svgRef}
      viewBox={`${box.x0} ${box.z0} ${box.x1 - box.x0} ${box.z1 - box.z0}`}
      className={`hp-plan ${className ?? ''}`}
      data-variant={variant}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {/* The site. */}
      {site.kind === 'garden' && variant !== 'card' ? (
        <>
          <rect x={box.x0} y={box.z0} width={box.x1 - box.x0} height={box.z1 - box.z0} className="hp-grass" />
          {site.deck ? <R r={site.deck} className="hp-deck" /> : null}
          {site.pool ? <R r={site.pool} className="hp-pool" rx={0.2} /> : null}
          {site.trees.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.z} r={(t.poplar ? 0.9 : 1.5) * t.s} className="hp-tree" />
          ))}
        </>
      ) : null}
      {site.kind === 'ph' ? (
        <>
          <rect x={site.lot.x0 - 0.3} y={site.lot.z0} width={0.3 - h} height={site.lot.z1 - site.lot.z0 + 0.3} className="hp-party" />
          <rect x={site.lot.x1 + h} y={site.lot.z0} width={0.3 - h} height={site.lot.z1 - site.lot.z0 + 0.3} className="hp-party" />
          <rect x={site.lot.x0 - 0.3} y={site.lot.z1 + h} width={site.lot.x1 - site.lot.x0 + 0.6} height={0.3 - h} className="hp-party" />
          {site.trees.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.z} r={1.5 * t.s} className="hp-tree" />
          ))}
        </>
      ) : null}

      {/* Rooms. */}
      {home.rooms.map((r) => (
        <rect
          key={r.id}
          x={r.x0}
          y={r.z0}
          width={r.x1 - r.x0}
          height={r.z1 - r.z0}
          className={`hp-room hp-floor-${r.floor}${r.interior ? '' : ' is-out'}${r.id === here ? ' is-here' : ''}`}
          onClick={onPick ? () => onPick(r.id) : undefined}
        />
      ))}
      {site.kind === 'city' && site.balcony ? <R r={site.balcony} className="hp-rail" /> : null}

      {/* Furniture. */}
      {detailed ? (
        <g className="hp-furniture">
          {home.items.map((it, i) => (
            <Furniture key={i} it={it} />
          ))}
          {site.kind === 'ph' && variant === 'full'
            ? site.trees.map((t, i) => <circle key={`t${i}`} cx={t.x} cy={t.z} r={0.12} className="hp-item" />)
            : null}
        </g>
      ) : null}

      {/* Walls, windows, doors. */}
      {solid.map((r, i) => (
        <R key={i} r={r} className="hp-wall" />
      ))}
      {glass.map((g, i) => (
        <g key={i}>
          <R r={g.r} className="hp-window" />
          <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} className="hp-glass" />
        </g>
      ))}
      {detailed
        ? doors.map((d, i) => (
            <g key={i}>
              <path d={d.arc} className="hp-swing" />
              <line x1={d.leaf[0]} y1={d.leaf[1]} x2={d.leaf[2]} y2={d.leaf[3]} className="hp-leaf" />
            </g>
          ))
        : null}

      {/* Names, areas and sizes. */}
      {variant === 'full' && labels
        ? home.rooms.map((r) => {
            const l = labels[r.id];
            if (!l) return null;
            const vp = home.viewpoints.find((v) => v.room === r.id);
            const big = !r.interior && (r.x1 - r.x0) * (r.z1 - r.z0) > 60;
            const [x, z] = big && vp ? [vp.x, vp.z - 0.9] : [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
            const [w, d] = innerSize(r);
            const fs = Math.min(0.36, Math.max(0.2, Math.min(w, d) / 5.2));
            return (
              <text key={r.id} x={x} y={z} className="hp-label" style={{ fontSize: fs }} textAnchor="middle">
                <tspan x={x} dy={l.area ? -fs * 0.35 : fs * 0.35} className="hp-label-name">
                  {l.name}
                </tspan>
                {l.area ? (
                  <tspan x={x} dy={fs * 1.2} className="hp-label-area">
                    {l.area}
                  </tspan>
                ) : null}
                {l.size ? (
                  <tspan x={x} dy={fs * 1.1} className="hp-label-area">
                    {l.size}
                  </tspan>
                ) : null}
              </text>
            );
          })
        : null}

      {/* Overall dimensions and north. */}
      {variant === 'full' && dims ? (
        <g className="hp-dims">
          <line x1={core.x0} y1={box.z0 + 0.55} x2={core.x1} y2={box.z0 + 0.55} />
          <line x1={core.x0} y1={box.z0 + 0.4} x2={core.x0} y2={box.z0 + 0.7} />
          <line x1={core.x1} y1={box.z0 + 0.4} x2={core.x1} y2={box.z0 + 0.7} />
          <text x={(core.x0 + core.x1) / 2} y={box.z0 + 0.42} textAnchor="middle">
            {dims.width}
          </text>
          <line x1={box.x0 + 0.55} y1={core.z0} x2={box.x0 + 0.55} y2={core.z1} />
          <line x1={box.x0 + 0.4} y1={core.z0} x2={box.x0 + 0.7} y2={core.z0} />
          <line x1={box.x0 + 0.4} y1={core.z1} x2={box.x0 + 0.7} y2={core.z1} />
          <text x={box.x0 + 0.42} y={(core.z0 + core.z1) / 2} textAnchor="middle" transform={`rotate(-90 ${box.x0 + 0.42} ${(core.z0 + core.z1) / 2})`}>
            {dims.depth}
          </text>
          <g transform={`translate(${box.x1 - 0.8} ${box.z0 + 0.9})`} className="hp-north">
            <circle r={0.42} />
            <path d="M0 -0.32 L0.17 0.2 L0 0.1 L-0.17 0.2 Z" />
            <text y={-0.5} textAnchor="middle">
              N
            </text>
          </g>
        </g>
      ) : null}

      {children}

      {markerRef ? (
        <g ref={markerRef} className="hp-marker">
          <path d="M0 0 L-1.6 -2.8 A3.2 3.2 0 0 1 1.6 -2.8 Z" className="hp-cone" />
          <circle r={0.38} className="hp-dot" />
        </g>
      ) : null}
    </svg>
  );
}
