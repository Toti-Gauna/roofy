/**
 * The homes of the demo portal and the 360 tour: one data model for the 3D scene, the floor plan, the tour's stops and
 * the walkthrough. A home is a set of rectangular rooms (walls are derived from their edges), the openings cut in those
 * walls, the furniture, the site around it (garden, city, PH) and where the camera stands in each room.
 *
 * Units are meters. Top view: x grows to the east, z to the south; y is up. Walls run along the rooms' edges, centered on
 * them, `WALL_T` thick. Names and texts live in `messages/*.json`: never here.
 */

export const WALL_T = 0.14;
export const EYE_H = 1.55;
/** The walkthrough's eye height, as in the plan-to-walkthrough method: about 1.5 m. */
export const WALK_EYE_H = 1.5;

export type RoomKind =
  | 'living'
  | 'comedor'
  | 'cocina'
  | 'dormitorio'
  | 'bano'
  | 'toilette'
  | 'pasillo'
  | 'patio'
  | 'balcon'
  | 'galeria'
  | 'jardin'
  | 'estudio';

export type Floor = 'wood' | 'tile' | 'tileSmall' | 'deck' | 'terracotta' | 'concrete' | 'grass';

export interface Room {
  id: string;
  kind: RoomKind;
  /** «Dormitorio 2»: the number shown after the kind, when there is more than one. */
  n?: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  interior: boolean;
  floor: Floor;
  /** An outdoor room with a roof over it (a gallery). */
  covered?: boolean;
}

export type OpeningKind = 'door' | 'open' | 'window';

/** A hole in a wall line: along x (`z` = `at`) or along z (`x` = `at`), from `from` to `to`, `bottom` to `top` high. */
export interface Opening {
  axis: 'x' | 'z';
  at: number;
  from: number;
  to: number;
  bottom: number;
  top: number;
  kind: OpeningKind;
  /** Doors: which end the leaf hangs from, and into which side (+: toward growing z or x) it opens. */
  hinge?: 'from' | 'to';
  swing?: '+' | '-';
}

export type Face = 'N' | 'E' | 'S' | 'W';

export type ItemType =
  | 'sofa'
  | 'armchair'
  | 'coffeeTable'
  | 'tvUnit'
  | 'rug'
  | 'dining'
  | 'pendant'
  | 'bedDouble'
  | 'bedSingle'
  | 'nightstand'
  | 'wardrobe'
  | 'desk'
  | 'shelf'
  | 'kitchenRun'
  | 'uppers'
  | 'fridge'
  | 'island'
  | 'vanity'
  | 'toilet'
  | 'shower'
  | 'tub'
  | 'plant'
  | 'floorLamp'
  | 'art'
  | 'lounger'
  | 'outdoorDining'
  | 'planter'
  | 'bbq'
  | 'bench'
  | 'washer';

/**
 * A piece of furniture: centered at (x, z), `w` wide and `d` deep, its front facing `face` (S: toward +z). Wall-backed
 * pieces (TV unit, kitchen run, wardrobe, art…) put their back on the side opposite to `face`.
 */
export interface Item {
  type: ItemType;
  x: number;
  z: number;
  w: number;
  d: number;
  face: Face;
  /** Kitchen runs: where the sink and the cooktop sit, from the run's left end (seen from the front), in meters. */
  sink?: number;
  cooktop?: number;
  /** A color key from the scene's palette (sofas, rugs, art). */
  tone?: string;
}

export interface ViewPoint {
  room: string;
  x: number;
  z: number;
  /** Degrees: 0 looks north (−z), 90 east (+x). */
  yaw: number;
  pitch: number;
}

export interface InfoPoint {
  id: string;
  room: string;
  x: number;
  y: number;
  z: number;
}

export type Site =
  | {
      kind: 'garden';
      /** The lot, with its fence. */
      lot: Rect;
      pool?: Rect;
      deck?: Rect;
      trees: { x: number; z: number; s: number; poplar?: boolean }[];
    }
  | { kind: 'city'; /** How high the apartment is above the street. */ height: number; balcony?: Rect }
  | { kind: 'ph'; lot: Rect; trees: { x: number; z: number; s: number }[] };

export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface Home {
  id: string;
  wallH: number;
  rooms: Room[];
  openings: Opening[];
  items: Item[];
  site: Site;
  viewpoints: ViewPoint[];
  infos: InfoPoint[];
  /** Where the tour starts. */
  start: string;
  /** The walkthrough proposed before the visitor draws one, as plan points. */
  walk: [number, number][];
  /** Zones for the corners' soft shadow: open-plan rooms read as one. Default: each interior room. */
  aoZones?: Rect[];
}

export interface Wall {
  axis: 'x' | 'z';
  at: number;
  from: number;
  to: number;
}

const EPS = 1e-6;

/** The wall lines: every interior room's edge, merged where rooms share it. */
export function walls(home: Home): Wall[] {
  const lines = new Map<string, [number, number][]>();
  const add = (axis: 'x' | 'z', at: number, a: number, b: number) => {
    const key = `${axis}:${at.toFixed(3)}`;
    lines.set(key, [...(lines.get(key) ?? []), [Math.min(a, b), Math.max(a, b)]]);
  };
  for (const r of home.rooms) {
    if (!r.interior) continue;
    add('x', r.z0, r.x0, r.x1);
    add('x', r.z1, r.x0, r.x1);
    add('z', r.x0, r.z0, r.z1);
    add('z', r.x1, r.z0, r.z1);
  }
  const out: Wall[] = [];
  for (const [key, spans] of lines) {
    const [axis, at] = key.split(':');
    spans.sort((p, q) => p[0] - q[0]);
    let [a, b] = spans[0];
    for (const [c, d] of spans.slice(1)) {
      if (c <= b + EPS) b = Math.max(b, d);
      else {
        out.push({ axis: axis as 'x' | 'z', at: Number(at), from: a, to: b });
        [a, b] = [c, d];
      }
    }
    out.push({ axis: axis as 'x' | 'z', at: Number(at), from: a, to: b });
  }
  return out;
}

export const openingsOn = (home: Home, w: Wall) =>
  home.openings.filter((o) => o.axis === w.axis && Math.abs(o.at - w.at) < EPS && o.from >= w.from - 0.01 && o.to <= w.to + 0.01).sort((a, b) => a.from - b.from);

export const roomById = (home: Home, id: string): Room => {
  const r = home.rooms.find((x) => x.id === id);
  if (!r) throw new Error(`No room ${id} in ${home.id}`);
  return r;
};

/** The room a plan point falls in (the first one listed, when on a shared edge). */
export const roomAt = (home: Home, x: number, z: number): Room | undefined =>
  home.rooms.find((r) => x >= r.x0 - EPS && x <= r.x1 + EPS && z >= r.z0 - EPS && z <= r.z1 + EPS);

export const viewpoint = (home: Home, room: string): ViewPoint => {
  const v = home.viewpoints.find((p) => p.room === room);
  if (!v) throw new Error(`No viewpoint for ${room} in ${home.id}`);
  return v;
};

export interface Link {
  a: string;
  b: string;
  x: number;
  z: number;
}

/** The ways between rooms: each door or open passage, with the rooms on both sides of it. */
export function links(home: Home): Link[] {
  const out: Link[] = [];
  for (const o of home.openings) {
    if (o.kind === 'window' || o.bottom > 0.05) continue;
    const mid = (o.from + o.to) / 2;
    const [x, z] = o.axis === 'x' ? [mid, o.at] : [o.at, mid];
    const [ax, az, bx, bz] = o.axis === 'x' ? [x, z - 0.2, x, z + 0.2] : [x - 0.2, z, x + 0.2, z];
    const a = roomAt(home, ax, az);
    const b = roomAt(home, bx, bz);
    if (a && b && a.id !== b.id) out.push({ a: a.id, b: b.id, x, z });
  }
  return out;
}

export const linksFrom = (home: Home, room: string): { to: string; x: number; z: number }[] =>
  links(home).flatMap((l) => (l.a === room ? [{ to: l.b, x: l.x, z: l.z }] : l.b === room ? [{ to: l.a, x: l.x, z: l.z }] : []));

/**
 * The walk from one room to another, as the doors it goes through: the camera passes each door's center, so it never
 * goes through a wall. Breadth-first over `links`; `[]` when `from` is `to` or there is no way.
 */
export function route(home: Home, from: string, to: string): { room: string; x: number; z: number }[] {
  if (from === to) return [];
  const prev = new Map<string, { from: string; x: number; z: number }>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const here = queue.shift()!;
    for (const next of linksFrom(home, here)) {
      if (seen.has(next.to)) continue;
      seen.add(next.to);
      prev.set(next.to, { from: here, x: next.x, z: next.z });
      queue.push(next.to);
    }
  }
  if (!prev.has(to)) return [];
  const steps: { room: string; x: number; z: number }[] = [];
  for (let at = to; at !== from; at = prev.get(at)!.from) steps.unshift({ room: at, x: prev.get(at)!.x, z: prev.get(at)!.z });
  return steps;
}

/** The solid wall segments (walls minus their doors and open passages): what a walkthrough may not cross. */
export function solidRuns(home: Home): { x1: number; z1: number; x2: number; z2: number }[] {
  return walls(home).flatMap((w) => {
    const holes = openingsOn(home, w).filter((o) => o.kind !== 'window' && o.bottom < 0.05 && o.top > 1.9);
    const runs: [number, number][] = [];
    let cursor = w.from;
    for (const o of holes) {
      if (o.from > cursor) runs.push([cursor, o.from]);
      cursor = Math.max(cursor, o.to);
    }
    if (w.to > cursor) runs.push([cursor, w.to]);
    return runs.map(([a, b]) => (w.axis === 'x' ? { x1: a, z1: w.at, x2: b, z2: w.at } : { x1: w.at, z1: a, x2: w.at, z2: b }));
  });
}

function crosses(ax: number, az: number, bx: number, bz: number, s: { x1: number; z1: number; x2: number; z2: number }): number | null {
  const rx = bx - ax, rz = bz - az, sx = s.x2 - s.x1, sz = s.z2 - s.z1;
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((s.x1 - ax) * sz - (s.z1 - az) * sx) / den;
  const u = ((s.x1 - ax) * rz - (s.z1 - az) * rx) / den;
  // A little tolerance at the wall's ends (doors' jambs) and none along the path.
  return t > 1e-4 && t <= 1 && u >= -0.02 && u <= 1.02 ? t : null;
}

/**
 * A drawn walkthrough, cut where it first goes through a wall (the camera walks only where a person could). Returns the
 * points kept and whether it was cut.
 */
export function clipWalk(home: Home, pts: [number, number][]): { pts: [number, number][]; cut: boolean } {
  if (pts.length < 2) return { pts, cut: false };
  const runs = solidRuns(home);
  const out: [number, number][] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i];
    let hit: number | null = null;
    for (const s of runs) {
      const t = crosses(ax, az, bx, bz, s);
      if (t !== null && (hit === null || t < hit)) hit = t;
    }
    if (hit !== null) {
      const k = Math.max(0, hit - 0.25 / Math.max(Math.hypot(bx - ax, bz - az), 0.25));
      out.push([ax + (bx - ax) * k, az + (bz - az) * k]);
      return { pts: out, cut: true };
    }
    out.push([bx, bz]);
  }
  return { pts: out, cut: false };
}

/** The house's covered area: the interior rooms by their wall lines, plus half the outer walls. */
export function coveredArea(home: Home): number {
  const rooms = home.rooms.filter((r) => r.interior);
  const area = rooms.reduce((s, r) => s + (r.x1 - r.x0) * (r.z1 - r.z0), 0);
  const outer = walls(home).reduce((s, w) => {
    const len = w.to - w.from;
    // A wall is outer where only one side has an interior room.
    const mid = (w.from + w.to) / 2;
    const [ax, az, bx, bz] = w.axis === 'x' ? [mid, w.at - 0.1, mid, w.at + 0.1] : [w.at - 0.1, mid, w.at + 0.1, mid];
    const a = roomAt(home, ax, az)?.interior ?? false;
    const b = roomAt(home, bx, bz)?.interior ?? false;
    return a && b ? s : s + len;
  }, 0);
  return area + outer * (WALL_T / 2);
}

/** A room's inner size (walls taken off), in meters. */
export const innerSize = (r: Room): [number, number] => [r.x1 - r.x0 - (r.interior ? WALL_T : 0), r.z1 - r.z0 - (r.interior ? WALL_T : 0)];

export const bounds = (home: Home): Rect => {
  const rs = home.rooms;
  return {
    x0: Math.min(...rs.map((r) => r.x0)),
    z0: Math.min(...rs.map((r) => r.z0)),
    x1: Math.max(...rs.map((r) => r.x1)),
    z1: Math.max(...rs.map((r) => r.z1)),
  };
};

/** The rectangle an item covers on the plan, with its face taken into account. */
export function itemRect(it: Item): Rect {
  const [w, d] = it.face === 'N' || it.face === 'S' ? [it.w, it.d] : [it.d, it.w];
  return { x0: it.x - w / 2, z0: it.z - d / 2, x1: it.x + w / 2, z1: it.z + d / 2 };
}

/**
 * Local to world for an item: local x runs along its width (left to right seen from the front), local z toward its
 * front. Returns the world (x, z).
 */
export function toWorld(it: Pick<Item, 'x' | 'z' | 'face'>, lx: number, lz: number): [number, number] {
  switch (it.face) {
    case 'S':
      return [it.x + lx, it.z + lz];
    case 'N':
      return [it.x - lx, it.z - lz];
    case 'E':
      return [it.x + lz, it.z - lx];
    case 'W':
      return [it.x - lz, it.z + lx];
  }
}

/** The home itself, without the garden: what the cut-away model frames and orbits around. */
export function coreBounds(home: Home): Rect {
  const core = home.rooms.filter((r) => r.interior || r.covered || r.kind === 'balcon' || (home.site.kind === 'ph' && r.kind === 'patio'));
  return {
    x0: Math.min(...core.map((r) => r.x0)),
    z0: Math.min(...core.map((r) => r.z0)),
    x1: Math.max(...core.map((r) => r.x1)),
    z1: Math.max(...core.map((r) => r.z1)),
  };
}

/** A room's floor area (inner size), in m². */
export const roomArea = (r: Room): number => {
  const [w, d] = innerSize(r);
  return w * d;
};

/** The semi-covered area: galleries and balconies, by their outline. */
export const semiCoveredArea = (home: Home): number =>
  home.rooms.filter((r) => r.covered || r.kind === 'balcon').reduce((s, r) => s + (r.x1 - r.x0) * (r.z1 - r.z0), 0);
