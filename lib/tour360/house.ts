/**
 * Casa Aurora, the fictitious house of the 360 tour demo (`/<locale>/tour-360/`). One floor, L-shaped, with a patio and a
 * pool to the north (the sun comes from the north: the house is in Argentina). Everything here is data shared by the 3D
 * scene (components/tour360/scene.ts) and the floor plan (components/tour360/FloorPlan.tsx), so both always agree.
 *
 * Units are meters. Top view: x grows to the east, z to the south; y is up. Walls run along the lines below (centered on
 * them, `WALL_T` thick). Names and texts live in `messages/*.json` (`tour360.rooms.*`, `tour360.info.*`): never here.
 */

export const WALL_H = 2.7;
export const WALL_T = 0.14;
export const EYE_H = 1.55;

export const ROOM_IDS = ['living', 'cocina', 'dormitorio', 'bano', 'patio'] as const;
export type RoomId = (typeof ROOM_IDS)[number];

export interface Room {
  id: RoomId;
  /** Bounds on the plan, from wall line to wall line. */
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  interior: boolean;
}

export const ROOMS: Room[] = [
  { id: 'living', x0: 0, z0: 0, x1: 6.5, z1: 5.2, interior: true },
  { id: 'cocina', x0: 6.5, z0: 0, x1: 11, z1: 5.2, interior: true },
  { id: 'dormitorio', x0: 0, z0: 5.2, x1: 5, z1: 9.4, interior: true },
  { id: 'bano', x0: 5, z0: 5.2, x1: 7.6, z1: 9.4, interior: true },
  { id: 'patio', x0: -1.5, z0: -10.5, x1: 12.5, z1: 0, interior: false },
];

export const roomById = (id: RoomId): Room => ROOMS.find((r) => r.id === id)!;

/** A wall line: along x (`z` fixed) or along z (`x` fixed). */
export interface Wall {
  axis: 'x' | 'z';
  at: number;
  from: number;
  to: number;
}

export const WALLS: Wall[] = [
  { axis: 'x', at: 0, from: 0, to: 11 }, // north façade, to the patio
  { axis: 'z', at: 0, from: 0, to: 9.4 }, // west
  { axis: 'z', at: 11, from: 0, to: 5.2 }, // east of the kitchen
  { axis: 'x', at: 5.2, from: 0, to: 11 }, // living | bedroom, kitchen | bathroom, and the kitchen's south façade
  { axis: 'z', at: 7.6, from: 5.2, to: 9.4 }, // east of the bathroom
  { axis: 'x', at: 9.4, from: 0, to: 7.6 }, // south
  { axis: 'z', at: 6.5, from: 0, to: 5.2 }, // living | kitchen (mostly open)
  { axis: 'z', at: 5, from: 5.2, to: 9.4 }, // bedroom | bathroom
];

export type OpeningKind = 'door' | 'open' | 'window';

/** A hole in a wall line, from `from` to `to` along it and from `bottom` to `top` in height. Windows carry glass. */
export interface Opening {
  axis: 'x' | 'z';
  at: number;
  from: number;
  to: number;
  bottom: number;
  top: number;
  kind: OpeningKind;
}

export const OPENINGS: Opening[] = [
  // The living's 4.5 m sliding window to the patio: one glass leaf, the other open.
  { axis: 'x', at: 0, from: 1, to: 3.3, bottom: 0, top: 2.4, kind: 'window' },
  { axis: 'x', at: 0, from: 3.3, to: 5.5, bottom: 0, top: 2.4, kind: 'open' },
  { axis: 'x', at: 0, from: 7.4, to: 10.2, bottom: 1, top: 2.2, kind: 'window' }, // kitchen, over the sink
  { axis: 'z', at: 11, from: 1.9, to: 3.1, bottom: 1.1, top: 2.2, kind: 'window' }, // kitchen, east
  { axis: 'x', at: 5.2, from: 8.2, to: 9.8, bottom: 1, top: 2.2, kind: 'window' }, // dining, south
  { axis: 'z', at: 6.5, from: 0.9, to: 4.5, bottom: 0, top: 2.45, kind: 'open' }, // living ↔ kitchen
  { axis: 'x', at: 5.2, from: 3.9, to: 4.8, bottom: 0, top: 2.1, kind: 'door' }, // living ↔ bedroom
  { axis: 'z', at: 5, from: 5.6, to: 6.4, bottom: 0, top: 2.1, kind: 'door' }, // bedroom ↔ bathroom
  { axis: 'z', at: 0, from: 6.6, to: 8.4, bottom: 0.9, top: 2.2, kind: 'window' }, // bedroom, west
  { axis: 'x', at: 9.4, from: 6, to: 7, bottom: 1.7, top: 2.2, kind: 'window' }, // bathroom
];

/** The pool, on the patio. */
export const POOL = { x0: 2.5, z0: -7.6, x1: 8.5, z1: -4.4 } as const;
/** The wooden deck along the façade. */
export const DECK = { x0: 0, z0: -3.2, x1: 11, z1: 0 } as const;

/** Where the camera stands in each room, and where it looks when it arrives by a jump (degrees; 0 = north, 90 = east). */
export interface ViewPoint {
  room: RoomId;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
}

export const VIEWPOINTS: ViewPoint[] = [
  { room: 'living', x: 5.5, z: 4.2, yaw: -42, pitch: -6 },
  { room: 'cocina', x: 7.0, z: 3.0, yaw: 78, pitch: -8 },
  { room: 'dormitorio', x: 4.3, z: 6.1, yaw: -140, pitch: -10 },
  { room: 'bano', x: 5.8, z: 6.6, yaw: 125, pitch: -10 },
  { room: 'patio', x: 5.6, z: -9.2, yaw: 180, pitch: -8 },
];

export const viewpoint = (room: RoomId): ViewPoint => VIEWPOINTS.find((v) => v.room === room)!;

/** A way from one room to the next, through the door at (`x`, `z`): the hotspot sits there and the walk goes through it. */
export interface Link {
  a: RoomId;
  b: RoomId;
  x: number;
  z: number;
}

export const LINKS: Link[] = [
  { a: 'living', b: 'cocina', x: 6.5, z: 2.9 },
  { a: 'living', b: 'dormitorio', x: 4.35, z: 5.2 },
  { a: 'living', b: 'patio', x: 4.4, z: 0 },
  { a: 'dormitorio', b: 'bano', x: 5, z: 6.0 },
];

export const linksFrom = (room: RoomId): { to: RoomId; x: number; z: number }[] =>
  LINKS.flatMap((l) => (l.a === room ? [{ to: l.b, x: l.x, z: l.z }] : l.b === room ? [{ to: l.a, x: l.x, z: l.z }] : []));

/**
 * The walk from one room to another, as the doors it goes through: the camera passes each door's center, so it never
 * goes through a wall. Breadth-first over `LINKS`; `[]` when `from` is `to`.
 */
export function route(from: RoomId, to: RoomId): { room: RoomId; x: number; z: number }[] {
  if (from === to) return [];
  const prev = new Map<RoomId, { from: RoomId; x: number; z: number }>();
  const queue: RoomId[] = [from];
  const seen = new Set<RoomId>([from]);
  while (queue.length) {
    const here = queue.shift()!;
    for (const next of linksFrom(here)) {
      if (seen.has(next.to)) continue;
      seen.add(next.to);
      prev.set(next.to, { from: here, x: next.x, z: next.z });
      queue.push(next.to);
    }
  }
  if (!prev.has(to)) return [];
  const steps: { room: RoomId; x: number; z: number }[] = [];
  for (let at: RoomId = to; at !== from; at = prev.get(at)!.from) steps.unshift({ room: at, ...prev.get(at)! });
  return steps.map(({ room, x, z }) => ({ room, x, z }));
}

/** The points with a detail («i»), in world coordinates. Their titles and texts: `tour360.info.<id>`. */
export const INFO_IDS = ['ventanal', 'piso', 'isla', 'placard', 'ducha', 'pileta'] as const;
export type InfoId = (typeof INFO_IDS)[number];

export const INFO_POINTS: { id: InfoId; room: RoomId; x: number; y: number; z: number }[] = [
  { id: 'ventanal', room: 'living', x: 2.15, y: 1.55, z: 0.05 },
  { id: 'piso', room: 'living', x: 2.6, y: 0.02, z: 4.4 },
  { id: 'isla', room: 'cocina', x: 8.8, y: 0.98, z: 2.1 },
  { id: 'placard', room: 'dormitorio', x: 1.9, y: 1.5, z: 5.9 },
  { id: 'ducha', room: 'bano', x: 6.0, y: 1.6, z: 8.8 },
  { id: 'pileta', room: 'patio', x: 5.5, y: 0.0, z: -6 },
];

/** The house's outline (interior rooms), for the plan and the light inside. */
export const HOUSE_BOUNDS = { x0: 0, z0: 0, x1: 11, z1: 9.4 } as const;
