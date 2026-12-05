import { DECK, OPENINGS, POOL, ROOMS, WALLS, WALL_H, WALL_T, type Opening } from '@/lib/tour360/house';
import { hex, type Vec3 } from './math';

/**
 * Casa Aurora as triangles: walls cut by their openings, floors, the roof, the furniture, the patio and the pool. All of
 * it is boxes, cylinders and spheres built here, so the tour needs no model file and no image. Every vertex carries its
 * position, normal, color (linear) and material (`MAT`), 10 floats.
 */

export const MAT = {
  matte: 0,
  wood: 1,
  tile: 2,
  grass: 3,
  water: 4,
  emissive: 5,
  gloss: 6,
  stone: 7,
  deck: 8,
  fabric: 9,
  mirror: 10,
  plaster: 11,
  leaf: 12,
  tileSmall: 13,
} as const;

export const STRIDE = 10;

class Mesh {
  readonly v: number[] = [];

  /** One triangle, wound counter-clockwise when seen from where `n` points (fixed here when it is not). */
  tri(a: Vec3, b: Vec3, c: Vec3, na: Vec3, nb: Vec3, nc: Vec3, col: Vec3, mat: number) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    const n = [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]];
    const flip = gx * n[0] + gy * n[1] + gz * n[2] < 0;
    const list: [Vec3, Vec3][] = flip ? [[a, na], [c, nc], [b, nb]] : [[a, na], [b, nb], [c, nc]];
    for (const [p, q] of list) this.v.push(p[0], p[1], p[2], q[0], q[1], q[2], col[0], col[1], col[2], mat);
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3, col: Vec3, mat: number) {
    this.tri(a, b, c, n, n, n, col, mat);
    this.tri(a, c, d, n, n, n, col, mat);
  }

  /** An axis-aligned box. `skip` leaves faces out (e.g. 'y0' for what stands on the floor). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: Vec3, mat: number, skip = '') {
    if (!skip.includes('x1')) this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], col, mat);
    if (!skip.includes('x0')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, mat);
    if (!skip.includes('y1')) this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], col, mat);
    if (!skip.includes('y0')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, mat);
    if (!skip.includes('z1')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, mat);
    if (!skip.includes('z0')) this.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], col, mat);
  }

  cylinder(cx: number, cz: number, y0: number, y1: number, r: number, col: Vec3, mat: number, seg = 20, r1 = r) {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const slope = (r - r1) / (y1 - y0);
      const n0 = norm([c0, slope, s0]), n1 = norm([c1, slope, s1]);
      const p00: Vec3 = [cx + c0 * r, y0, cz + s0 * r], p01: Vec3 = [cx + c1 * r, y0, cz + s1 * r];
      const p10: Vec3 = [cx + c0 * r1, y1, cz + s0 * r1], p11: Vec3 = [cx + c1 * r1, y1, cz + s1 * r1];
      this.tri(p00, p01, p11, n0, n1, n1, col, mat);
      this.tri(p00, p11, p10, n0, n1, n0, col, mat);
      this.tri([cx, y1, cz], p10, p11, [0, 1, 0], [0, 1, 0], [0, 1, 0], col, mat);
      this.tri([cx, y0, cz], p01, p00, [0, -1, 0], [0, -1, 0], [0, -1, 0], col, mat);
    }
  }

  /** A sphere, squashed by (sx, sy, sz), lumpy by `bumps` (leaves). */
  sphere(cx: number, cy: number, cz: number, r: number, col: Vec3, mat: number, sy = 1, bumps = 0, seed = 1) {
    const lat = 10, lon = 16;
    const point = (i: number, j: number): [Vec3, Vec3] => {
      const t = (i / lat) * Math.PI, p = (j / lon) * Math.PI * 2;
      const n: Vec3 = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)];
      const k = 1 + bumps * (0.6 * Math.sin(3 * p + seed * 1.7) * Math.sin(2 * t + seed) + 0.4 * Math.sin(5 * p - seed + 3 * t));
      return [[cx + n[0] * r * k, cy + n[1] * r * sy * k, cz + n[2] * r * k], n];
    };
    for (let i = 0; i < lat; i++) {
      for (let j = 0; j < lon; j++) {
        const [a, na] = point(i, j), [b, nb] = point(i + 1, j), [c, nc] = point(i + 1, j + 1), [d, nd] = point(i, j + 1);
        if (i > 0) this.tri(a, b, d, na, nb, nd, col, mat);
        if (i < lat - 1) this.tri(b, c, d, nb, nc, nd, col, mat);
      }
    }
  }
}

const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

const C = {
  wall: hex('#ece6dc'),
  ceiling: hex('#f3f0ea'),
  fascia: hex('#3b3a3c'),
  frame: hex('#26262a'),
  oak: hex('#b48f6a'),
  oakLight: hex('#c9a27a'),
  walnut: hex('#6a4a33'),
  black: hex('#1b1b1d'),
  linen: hex('#c4b8a6'),
  linenDark: hex('#a99d8b'),
  terracotta: hex('#b5613f'),
  ochre: hex('#c99847'),
  sage: hex('#6f7f6a'),
  cognac: hex('#8b5735'),
  rug: hex('#d6cab5'),
  pot: hex('#a35b3e'),
  leaf: hex('#4b6a37'),
  leafDark: hex('#3d5a2e'),
  porcelain: hex('#c9c4bc'),
  cabinet: hex('#4b5a51'),
  cabinetLight: hex('#e8e3db'),
  counter: hex('#e9e5de'),
  steel: hex('#b6b9bc'),
  white: hex('#f1eee9'),
  sheet: hex('#efebe4'),
  duvet: hex('#e2dbd0'),
  headboard: hex('#a69a8a'),
  bathTile: hex('#e3ded6'),
  showerTile: hex('#8f9592'),
  bathFloor: hex('#bfbab3'),
  grass: hex('#6e8f45'),
  deck: hex('#9b7b5e'),
  coping: hex('#ddd6c9'),
  water: hex('#2a8fa3'),
  fence: hex('#d8d2c8'),
  trunk: hex('#6b5443'),
  canvas: hex('#efe8dc'),
};

/** Warm light, as emitted radiance (linear, above 1 on purpose: the tone mapping rolls it off). */
const glow = (k: number): Vec3 => [1.0 * k, 0.74 * k, 0.46 * k];

const H = WALL_H;
const h = WALL_T / 2;

export interface SceneData {
  opaque: Float32Array;
  glass: Float32Array;
  /** Soft contact shadows under the furniture: the color slots carry the quad's local uv. */
  blobs: Float32Array;
  lamps: { pos: Vec3; color: Vec3 }[];
  /** Interior rooms' inner bounds (x0, z0, x1, z1), for the corners' ambient occlusion. */
  rooms: [number, number, number, number][];
}

export function buildScene(): SceneData {
  const m = new Mesh();
  const glass = new Mesh();
  const blobs = new Mesh();

  const blob = (x0: number, z0: number, x1: number, z1: number, y = 0.016, pad = 0.18) => {
    const a = [x0 - pad, z0 - pad, x1 + pad, z1 + pad];
    // The color slots carry the corner's position in the quad (−1…1) and the quad's size, for the falloff. Drawn without
    // culling, so the winding does not matter.
    const w = a[2] - a[0], d = a[3] - a[1];
    const corners: [number, number, number, number][] = [
      [a[0], a[1], -1, -1],
      [a[0], a[3], -1, 1],
      [a[2], a[3], 1, 1],
      [a[2], a[1], 1, -1],
    ];
    for (const idx of [0, 1, 2, 0, 2, 3]) {
      const [x, z, u, v] = corners[idx];
      blobs.v.push(x, y, z, 0, 1, 0, u, v, Math.min(w, d), 0);
    }
  };

  // ---- Floors, ceiling and roof ------------------------------------------------------------------
  for (const r of ROOMS) {
    if (!r.interior) continue;
    const mat = r.id === 'cocina' ? MAT.tile : r.id === 'bano' ? MAT.tileSmall : MAT.wood;
    const col = r.id === 'cocina' ? C.porcelain : r.id === 'bano' ? C.bathFloor : C.oak;
    m.box(r.x0, -0.12, r.z0, r.x1, 0, r.z1, col, mat, 'y0');
  }
  // One slab is the ceiling inside and the roof outside, with an overhang over the patio and a dark fascia on top.
  m.box(-0.45, H, -0.95, 11.45, H + 0.3, 5.2 + 0.4, C.ceiling, MAT.matte);
  m.box(-0.45, H, 5.2, 7.6 + 0.45, H + 0.3, 9.4 + 0.45, C.ceiling, MAT.matte);
  m.box(-0.5, H + 0.3, -1.0, 11.5, H + 0.42, 5.2 + 0.45, C.fascia, MAT.matte, 'y0');
  m.box(-0.5, H + 0.3, 5.2, 7.6 + 0.5, H + 0.42, 9.4 + 0.5, C.fascia, MAT.matte, 'y0');

  // ---- Walls, cut by their openings ---------------------------------------------------------------
  for (const w of WALLS) {
    const holes = OPENINGS.filter((o) => o.axis === w.axis && o.at === w.at && o.from >= w.from - 0.01 && o.to <= w.to + 0.01).sort((a, b) => a.from - b.from);
    const piece = (a: number, b: number, y0: number, y1: number) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      // Full-height pieces go into the slab, so no seam of sky shows where the wall meets the ceiling.
      const top = y1 >= H ? H + 0.1 : y1;
      if (w.axis === 'x') m.box(a, y0, w.at - h, b, top, w.at + h, C.wall, MAT.plaster);
      else m.box(w.at - h, y0, a, w.at + h, top, b, C.wall, MAT.plaster);
    };
    let cursor = w.from - h;
    for (const o of holes) {
      piece(cursor, o.from, 0, H);
      piece(o.from, o.to, 0, o.bottom);
      piece(o.from, o.to, o.top, H);
      cursor = o.to;
    }
    piece(cursor, w.to + h, 0, H);
  }

  // Frames (slim black aluminium), sills and glass in the windows; jambs in the doors.
  const along = (o: Opening, a: number, b: number, y0: number, y1: number, d0: number, d1: number, col: Vec3, mat: number, target = m) => {
    if (o.axis === 'x') target.box(a, y0, o.at + d0, b, y1, o.at + d1, col, mat);
    else target.box(o.at + d0, y0, a, o.at + d1, y1, b, col, mat);
  };
  for (const o of OPENINGS) {
    const f = 0.045;
    if (o.kind === 'window' || (o.kind === 'open' && o.at === 0 && o.axis === 'x')) {
      along(o, o.from, o.to, o.top - f, o.top, -0.04, 0.04, C.frame, MAT.gloss);
      if (o.bottom > 0) along(o, o.from, o.to, o.bottom, o.bottom + f, -0.04, 0.04, C.frame, MAT.gloss);
      else along(o, o.from, o.to, 0, 0.02, -0.04, 0.04, C.frame, MAT.gloss);
      along(o, o.from, o.from + f, o.bottom, o.top, -0.04, 0.04, C.frame, MAT.gloss);
      along(o, o.to - f, o.to, o.bottom, o.top, -0.04, 0.04, C.frame, MAT.gloss);
      if (o.kind === 'window') {
        if (o.to - o.from > 1.5) along(o, (o.from + o.to) / 2 - f / 2, (o.from + o.to) / 2 + f / 2, o.bottom, o.top, -0.035, 0.035, C.frame, MAT.gloss);
        along(o, o.from + f, o.to - f, o.bottom + (o.bottom > 0 ? f : 0.02), o.top - f, -0.004, 0.004, [0, 0, 0], 0, glass);
        if (o.bottom > 0.5) along(o, o.from - 0.04, o.to + 0.04, o.bottom - 0.03, o.bottom, -0.11, 0.11, C.white, MAT.stone);
      }
    } else if (o.kind === 'door') {
      const j = 0.035;
      along(o, o.from, o.from + j, 0, o.top, -h - 0.01, h + 0.01, C.white, MAT.gloss);
      along(o, o.to - j, o.to, 0, o.top, -h - 0.01, h + 0.01, C.white, MAT.gloss);
      along(o, o.from, o.to, o.top - j, o.top, -h - 0.01, h + 0.01, C.white, MAT.gloss);
    }
  }
  // Door leaves, open into the bedroom and the bathroom.
  m.box(3.93, 0.01, 5.27, 3.97, 2.05, 6.12, C.oakLight, MAT.wood);
  m.box(3.97, 0.95, 6.02, 4.05, 0.98, 6.06, C.black, MAT.gloss);
  m.box(5.08, 0.01, 5.63, 5.87, 2.05, 5.67, C.oakLight, MAT.wood);

  // Recessed ceiling lights.
  const spot = (x: number, z: number) => m.box(x - 0.06, H - 0.006, z - 0.06, x + 0.06, H, z + 0.06, glow(2.2), MAT.emissive, 'y1');
  [[1.6, 1.4], [1.6, 3.8], [4.6, 1.4], [4.6, 3.8], [7.6, 1.5], [9.8, 1.5], [9.8, 3.6], [1.4, 6.6], [3.6, 6.6], [6.3, 6.4], [6.3, 8.0]].forEach(([x, z]) => spot(x, z));

  // ---- Living -----------------------------------------------------------------------------------
  m.box(1.1, 0, 1.3, 4.75, 0.012, 4.3, C.rug, MAT.fabric, 'y0');
  // Sofa facing the TV wall (west).
  m.box(3.58, 0, 1.5, 4.5, 0.1, 4.1, C.black, MAT.matte, 'y0');
  m.box(3.55, 0.1, 1.48, 4.52, 0.4, 4.12, C.linenDark, MAT.fabric);
  m.box(4.2, 0.4, 1.48, 4.52, 0.86, 4.12, C.linenDark, MAT.fabric);
  m.box(3.55, 0.4, 1.48, 4.2, 0.62, 1.68, C.linenDark, MAT.fabric);
  m.box(3.55, 0.4, 3.92, 4.2, 0.62, 4.12, C.linenDark, MAT.fabric);
  m.box(3.6, 0.4, 1.7, 4.18, 0.52, 2.78, C.linen, MAT.fabric);
  m.box(3.6, 0.4, 2.82, 4.18, 0.52, 3.9, C.linen, MAT.fabric);
  m.box(4.0, 0.52, 1.74, 4.2, 0.82, 2.76, C.linen, MAT.fabric);
  m.box(4.0, 0.52, 2.84, 4.2, 0.82, 3.86, C.linen, MAT.fabric);
  m.box(3.86, 0.52, 1.8, 4.02, 0.86, 2.24, C.terracotta, MAT.fabric);
  m.box(3.86, 0.52, 3.42, 4.02, 0.86, 3.86, C.ochre, MAT.fabric);
  blob(3.55, 1.48, 4.52, 4.12);
  // Coffee table.
  m.box(2.3, 0.34, 2.2, 3.1, 0.39, 3.4, C.walnut, MAT.wood);
  for (const [x, z] of [[2.36, 2.26], [3.04, 2.26], [2.36, 3.34], [3.04, 3.34]]) m.box(x - 0.02, 0, z - 0.02, x + 0.02, 0.34, z + 0.02, C.black, MAT.gloss, 'y0');
  m.box(2.5, 0.39, 2.5, 2.75, 0.43, 2.8, C.ochre, MAT.matte);
  blob(2.3, 2.2, 3.1, 3.4, 0.018, 0.12);
  // TV wall: console and screen.
  m.box(h, 0, 1.5, 0.52, 0.12, 3.9, C.black, MAT.matte, 'y0');
  m.box(h, 0.12, 1.48, 0.54, 0.58, 3.92, C.walnut, MAT.wood);
  m.box(0.09, 1.0, 1.95, 0.13, 1.85, 3.45, C.black, MAT.gloss);
  m.box(0.2, 0.58, 3.4, 0.4, 0.86, 3.6, C.pot, MAT.gloss);
  blob(h, 1.48, 0.54, 3.92, 0.016, 0.1);
  // Armchair, cognac leather.
  m.box(1.35, 0.12, 4.2, 2.15, 0.42, 4.95, C.cognac, MAT.gloss);
  m.box(1.35, 0.42, 4.75, 2.15, 0.85, 4.95, C.cognac, MAT.gloss);
  m.box(1.35, 0.42, 4.2, 1.47, 0.62, 4.75, C.cognac, MAT.gloss);
  m.box(2.03, 0.42, 4.2, 2.15, 0.62, 4.75, C.cognac, MAT.gloss);
  for (const [x, z] of [[1.4, 4.25], [2.1, 4.25], [1.4, 4.9], [2.1, 4.9]]) m.box(x - 0.02, 0, z - 0.02, x + 0.02, 0.12, z + 0.02, C.black, MAT.matte, 'y0');
  blob(1.35, 4.2, 2.15, 4.95);
  // Art over the armchair.
  m.box(0.95, 1.25, 5.2 - h - 0.035, 2.65, 2.05, 5.2 - h, C.black, MAT.matte);
  m.box(1.0, 1.3, 5.2 - h - 0.04, 2.6, 2.0, 5.2 - h - 0.03, C.canvas, MAT.matte);
  m.box(1.15, 1.42, 5.2 - h - 0.045, 1.75, 1.86, 5.2 - h - 0.04, C.terracotta, MAT.matte);
  m.box(1.62, 1.36, 5.2 - h - 0.05, 2.45, 1.62, 5.2 - h - 0.045, C.sage, MAT.matte);
  m.box(1.95, 1.66, 5.2 - h - 0.05, 2.35, 1.9, 5.2 - h - 0.045, C.ochre, MAT.matte);
  // Floor lamp.
  m.cylinder(4.95, 1.15, 0, 0.03, 0.16, C.black, MAT.gloss);
  m.cylinder(4.95, 1.15, 0.03, 1.38, 0.014, C.black, MAT.gloss, 8);
  m.cylinder(4.95, 1.15, 1.32, 1.62, 0.2, glow(0.85), MAT.emissive, 24, 0.15);
  // Plant in the corner.
  m.cylinder(6.05, 0.45, 0, 0.5, 0.2, C.pot, MAT.matte, 20, 0.24);
  m.sphere(6.05, 0.95, 0.45, 0.32, C.leaf, MAT.leaf, 1.3, 0.12, 2);
  m.sphere(5.92, 1.35, 0.5, 0.26, C.leafDark, MAT.leaf, 1.2, 0.15, 3);
  m.sphere(6.15, 1.25, 0.36, 0.22, C.leaf, MAT.leaf, 1.1, 0.15, 4);
  blob(5.85, 0.25, 6.25, 0.65, 0.016, 0.12);

  // ---- Kitchen ----------------------------------------------------------------------------------
  const counter = (x0: number, z0: number, x1: number, z1: number) => {
    m.box(x0 + 0.04, 0, z0 + 0.04, x1 - 0.04, 0.1, z1 - 0.04, C.black, MAT.matte, 'y0');
    m.box(x0, 0.1, z0, x1, 0.88, z1, C.cabinet, MAT.matte);
    m.box(x0 - 0.02, 0.88, z0 - 0.02, x1 + 0.02, 0.92, z1 + 0.02, C.counter, MAT.stone);
  };
  const ix = 11 - h;
  counter(10.33, 0.4, ix, 4.4); // east run
  counter(7.2, h, 10.33, 0.67); // north run, under the window
  // Doors' seams on the runs.
  for (let z = 0.4; z <= 4.4; z += 0.6) m.box(10.3, 0.12, z - 0.004, 10.31, 0.86, z + 0.004, C.black, MAT.matte);
  for (let x = 7.2; x <= 10.33; x += 0.62) m.box(x - 0.004, 0.12, 0.67, x + 0.004, 0.86, 0.69, C.black, MAT.matte);
  // Sink, faucet, cooktop.
  m.box(8.45, 0.86, 0.2, 9.15, 0.925, 0.58, C.steel, MAT.gloss);
  m.cylinder(8.8, 0.15, 0.92, 1.25, 0.014, C.black, MAT.gloss, 8);
  m.box(8.785, 1.21, 0.15, 8.815, 1.24, 0.34, C.black, MAT.gloss);
  m.box(10.4, 0.92, 3.3, 10.88, 0.93, 3.95, C.black, MAT.gloss);
  // Upper cabinets around the east window, and the backsplash.
  m.box(10.6, 1.5, 0.4, ix, 2.3, 1.8, C.cabinetLight, MAT.matte);
  m.box(10.6, 1.5, 3.2, ix, 2.3, 4.4, C.cabinetLight, MAT.matte);
  m.box(10.9, 0.92, 0.4, ix, 1.1, 4.4, C.white, MAT.tileSmall);
  m.box(10.9, 1.1, 0.4, ix, 1.5, 1.9, C.white, MAT.tileSmall);
  m.box(10.9, 1.1, 3.1, ix, 1.5, 4.4, C.white, MAT.tileSmall);
  // Fridge.
  m.box(10.28, 0, 4.45, ix, 2.05, 5.2 - h, C.steel, MAT.gloss, 'y0');
  m.box(10.26, 0.9, 4.5, 10.28, 1.6, 4.53, C.black, MAT.gloss);
  // Island with a waterfall top.
  m.box(8.05, 0.1, 1.65, 9.55, 0.88, 2.5, C.cabinet, MAT.matte);
  m.box(7.98, 0.88, 1.6, 9.62, 0.93, 2.55, C.counter, MAT.stone);
  m.box(7.98, 0, 1.6, 8.03, 0.88, 2.55, C.counter, MAT.stone, 'y0');
  m.box(9.57, 0, 1.6, 9.62, 0.88, 2.55, C.counter, MAT.stone, 'y0');
  m.sphere(8.5, 0.99, 2.05, 0.09, C.ochre, MAT.matte, 0.6);
  m.sphere(8.66, 0.99, 2.12, 0.07, C.terracotta, MAT.matte, 0.7);
  blob(7.98, 1.6, 9.62, 2.55);
  // Dining table, four chairs and the pendant over it.
  m.box(7.3, 0.72, 3.75, 9.5, 0.76, 4.65, C.oak, MAT.wood);
  for (const [x, z] of [[7.4, 3.85], [9.4, 3.85], [7.4, 4.55], [9.4, 4.55]]) m.box(x - 0.03, 0, z - 0.03, x + 0.03, 0.72, z + 0.03, C.black, MAT.matte, 'y0');
  blob(7.3, 3.75, 9.5, 4.65, 0.016, 0.1);
  const chair = (x: number, z: number, back: number) => {
    m.box(x - 0.22, 0.43, z - 0.21, x + 0.22, 0.47, z + 0.21, C.oakLight, MAT.wood);
    for (const [dx, dz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) m.box(x + dx - 0.015, 0, z + dz - 0.015, x + dx + 0.015, 0.43, z + dz + 0.015, C.black, MAT.matte, 'y0');
    m.box(x - 0.21, 0.47, z + back * 0.18 - 0.015, x + 0.21, 0.88, z + back * 0.18 + 0.015, C.black, MAT.matte);
  };
  chair(7.85, 3.45, -1);
  chair(8.95, 3.45, -1);
  chair(7.85, 4.95, 1);
  chair(8.95, 4.95, 1);
  m.cylinder(8.4, 4.2, 1.72, H, 0.006, C.black, MAT.matte, 6);
  m.cylinder(8.4, 4.2, 1.5, 1.74, 0.3, C.black, MAT.gloss, 28, 0.06);
  m.box(8.2, 1.49, 4.0, 8.6, 1.5, 4.4, glow(1.8), MAT.emissive);

  // ---- Bedroom ----------------------------------------------------------------------------------
  const sw = 9.4 - h;
  m.box(0.9, 0, 6.8, 3.9, 0.012, 9.2, C.rug, MAT.fabric, 'y0');
  m.box(1.35, 0.12, 7.15, 3.45, 0.32, sw - 0.06, C.oakLight, MAT.wood);
  m.box(1.25, 0, sw - 0.1, 3.55, 1.2, sw, C.headboard, MAT.fabric, 'y0');
  m.box(1.4, 0.32, 7.2, 3.4, 0.55, sw - 0.12, C.sheet, MAT.fabric);
  m.box(1.36, 0.42, 7.16, 3.44, 0.6, 8.6, C.duvet, MAT.fabric);
  m.box(1.34, 0.42, 7.14, 3.46, 0.63, 7.55, C.sage, MAT.fabric);
  m.box(1.55, 0.55, 8.75, 2.35, 0.72, 9.15, C.white, MAT.fabric);
  m.box(2.45, 0.55, 8.75, 3.25, 0.72, 9.15, C.white, MAT.fabric);
  m.box(1.95, 0.58, 8.6, 2.85, 0.8, 8.72, C.terracotta, MAT.fabric);
  blob(1.25, 7.15, 3.55, sw);
  for (const x of [0.75, 3.6]) {
    m.box(x, 0, 8.85, x + 0.5, 0.5, sw, C.oakLight, MAT.wood, 'y0');
    m.box(x + 0.02, 0.24, 8.84, x + 0.48, 0.245, 8.86, C.black, MAT.matte);
    m.cylinder(x + 0.25, 9.08, 0.5, 0.68, 0.07, C.porcelain, MAT.gloss, 16, 0.05);
    m.cylinder(x + 0.25, 9.08, 0.66, 0.86, 0.14, glow(1.1), MAT.emissive, 20, 0.11);
    blob(x, 8.85, x + 0.5, sw, 0.016, 0.1);
  }
  // Wardrobe, wall to wall up to the door.
  m.box(h, 0, 5.2 + h, 3.55, 2.4, 5.87, C.cabinetLight, MAT.matte, 'y0');
  for (let x = 0.65; x < 3.55; x += 0.58) m.box(x - 0.004, 0.02, 5.87, x + 0.004, 2.38, 5.875, C.linenDark, MAT.matte);
  for (let x = 0.65; x < 3.55; x += 1.16) {
    m.box(x - 0.06, 1.0, 5.875, x - 0.045, 1.4, 5.9, C.black, MAT.gloss);
    m.box(x + 0.045, 1.0, 5.875, x + 0.06, 1.4, 5.9, C.black, MAT.gloss);
  }
  m.box(h, 2.4, 5.2 + h, 3.55, H, 5.89, C.wall, MAT.plaster);
  // A print over the bed.
  m.box(1.75, 1.45, sw - 0.13, 3.05, 2.15, sw - 0.1, C.black, MAT.matte);
  m.box(1.8, 1.5, sw - 0.135, 3.0, 2.1, sw - 0.13, C.canvas, MAT.matte);
  m.box(2.1, 1.62, sw - 0.14, 2.7, 1.98, sw - 0.135, C.ochre, MAT.matte);

  // ---- Bathroom ---------------------------------------------------------------------------------
  const bx0 = 5 + h, bx1 = 7.6 - h, bz0 = 5.2 + h, bz1 = 9.4 - h;
  const t = 0.012;
  // Tiles to 1.2 m on the walls, and to 2.1 m in the shower.
  m.box(bx0, 0, bz0, bx0 + t, 1.2, 5.6, C.bathTile, MAT.tileSmall, 'y0');
  m.box(bx0, 0, 6.4, bx0 + t, 1.2, 8.25, C.bathTile, MAT.tileSmall, 'y0');
  m.box(bx1 - t, 0, bz0, bx1, 1.2, 8.25, C.bathTile, MAT.tileSmall, 'y0');
  m.box(bx0, 0, bz0, bx1, 1.2, bz0 + t, C.bathTile, MAT.tileSmall, 'y0');
  m.box(bx0, 0, 8.25, bx0 + t, 2.1, bz1, C.showerTile, MAT.tileSmall, 'y0');
  m.box(bx1 - t, 0, 8.25, bx1, 2.1, bz1, C.showerTile, MAT.tileSmall, 'y0');
  m.box(bx0, 0, bz1 - t, bx1, 1.68, bz1, C.showerTile, MAT.tileSmall, 'y0');
  m.box(bx0, 0, bz1 - t, 6.0, 2.1, bz1, C.showerTile, MAT.tileSmall, 'y0');
  m.box(7.0, 0, bz1 - t, bx1, 2.1, bz1, C.showerTile, MAT.tileSmall, 'y0');
  m.box(bx0, 0, 8.25, bx1, 0.006, bz1, C.showerTile, MAT.tileSmall, 'y0');
  glass.box(bx0, 0.02, 8.24, 6.55, 2.0, 8.255, [0, 0, 0], 0);
  m.box(6.55, 0, 8.23, 6.57, 2.0, 8.27, C.black, MAT.gloss, 'y0');
  m.cylinder(6.9, bz1 - 0.12, 2.0, 2.04, 0.11, C.black, MAT.gloss);
  m.box(6.88, 2.04, bz1 - 0.12, 6.92, 2.06, bz1, C.black, MAT.gloss);
  // Floating vanity, basin and mirror.
  m.box(7.05, 0.32, 6.0, bx1 - t, 0.84, 7.4, C.oakLight, MAT.wood);
  m.box(7.02, 0.84, 5.98, bx1 - t, 0.88, 7.42, C.counter, MAT.stone);
  m.box(7.1, 0.88, 6.4, 7.45, 1.0, 7.0, C.white, MAT.gloss);
  m.cylinder(7.48, 6.7, 1.0, 1.22, 0.012, C.black, MAT.gloss, 8);
  m.box(7.38, 1.18, 6.69, 7.48, 1.2, 6.71, C.black, MAT.gloss);
  m.box(bx1 - t - 0.025, 1.1, 6.1, bx1 - t, 2.0, 7.3, [0.4, 0.42, 0.44], MAT.mirror);
  blob(7.05, 6.0, bx1, 7.4, 0.016, 0.1);
  // Toilet.
  m.box(bx1 - t - 0.2, 0.38, 7.62, bx1 - t, 0.84, 8.0, C.white, MAT.gloss);
  m.cylinder(bx1 - t - 0.36, 7.81, 0, 0.42, 0.19, C.white, MAT.gloss, 24, 0.2);
  blob(bx1 - 0.6, 7.6, bx1, 8.0, 0.016, 0.1);
  // A towel on a rail.
  m.box(bx0 + t, 1.3, 7.0, bx0 + 0.05, 1.33, 7.8, C.black, MAT.gloss);
  m.box(bx0 + 0.03, 0.78, 7.08, bx0 + 0.07, 1.32, 7.72, C.linen, MAT.fabric);

  // ---- Patio --------------------------------------------------------------------------------------
  // Grass all around, with a hole for the pool.
  const G = { x0: -40, z0: -45, x1: 50, z1: 40 };
  const gy0 = -0.4, gy = -0.02;
  m.box(G.x0, gy0, G.z0, G.x1, gy, POOL.z0 - 0.35, C.grass, MAT.grass);
  m.box(G.x0, gy0, POOL.z1 + 0.35, G.x1, gy, G.z1, C.grass, MAT.grass);
  m.box(G.x0, gy0, POOL.z0 - 0.35, POOL.x0 - 0.35, gy, POOL.z1 + 0.35, C.grass, MAT.grass);
  m.box(POOL.x1 + 0.35, gy0, POOL.z0 - 0.35, G.x1, gy, POOL.z1 + 0.35, C.grass, MAT.grass);
  // Coping around the pool, and the water.
  const cp = 0.35;
  m.box(POOL.x0 - cp, -0.12, POOL.z0 - cp, POOL.x1 + cp, 0.03, POOL.z0, C.coping, MAT.stone);
  m.box(POOL.x0 - cp, -0.12, POOL.z1, POOL.x1 + cp, 0.03, POOL.z1 + cp, C.coping, MAT.stone);
  m.box(POOL.x0 - cp, -0.12, POOL.z0, POOL.x0, 0.03, POOL.z1, C.coping, MAT.stone);
  m.box(POOL.x1, -0.12, POOL.z0, POOL.x1 + cp, 0.03, POOL.z1, C.coping, MAT.stone);
  m.quad([POOL.x0, -0.09, POOL.z0], [POOL.x0, -0.09, POOL.z1], [POOL.x1, -0.09, POOL.z1], [POOL.x1, -0.09, POOL.z0], [0, 1, 0], C.water, MAT.water);
  // Deck along the façade.
  m.box(DECK.x0 - 0.2, -0.14, DECK.z0, DECK.x1 + 0.2, 0, DECK.z1 - h, C.deck, MAT.deck, 'y0');
  // Two loungers by the pool.
  for (const x of [3.2, 4.4]) {
    m.box(x, 0.0, -4.05, x + 0.7, 0.28, -2.15, C.white, MAT.matte, 'y0');
    m.box(x + 0.04, 0.28, -3.5, x + 0.66, 0.36, -2.2, C.linen, MAT.fabric);
    m.box(x + 0.04, 0.3, -4.0, x + 0.66, 0.75, -3.45, C.linen, MAT.fabric);
    blob(x, -4.05, x + 0.7, -2.15, 0.006, 0.15);
  }
  // Outdoor table on the deck.
  m.box(8.2, 0.72, -2.4, 9.8, 0.76, -1.4, C.deck, MAT.deck);
  for (const [x, z] of [[8.3, -2.3], [9.7, -2.3], [8.3, -1.5], [9.7, -1.5]]) m.box(x - 0.03, 0, z - 0.03, x + 0.03, 0.72, z + 0.03, C.frame, MAT.matte, 'y0');
  blob(8.2, -2.4, 9.8, -1.4, 0.006, 0.12);
  chair(8.6, -2.75, -1);
  chair(9.4, -2.75, -1);
  // Planters on the deck.
  for (const x of [0.4, 6.0, 10.6]) {
    m.box(x - 0.25, 0, -0.75, x + 0.25, 0.55, -0.25, C.fascia, MAT.matte, 'y0');
    m.sphere(x, 0.75, -0.5, 0.3, C.leaf, MAT.leaf, 0.9, 0.18, x + 1);
  }
  // Fence and hedge.
  const fh = 1.9;
  const fence = { x0: -4, z0: -10.9, x1: 15, z1: 12.5 };
  m.box(fence.x0, gy0, fence.z0 - 0.2, fence.x1, fh, fence.z0, C.fence, MAT.plaster);
  m.box(fence.x0 - 0.2, gy0, fence.z0, fence.x0, fh, fence.z1, C.fence, MAT.plaster);
  m.box(fence.x1, gy0, fence.z0, fence.x1 + 0.2, fh, fence.z1, C.fence, MAT.plaster);
  m.box(fence.x0, gy0, fence.z1, fence.x1, fh, fence.z1 + 0.2, C.fence, MAT.plaster);
  for (let x = fence.x0 + 0.6; x < fence.x1; x += 0.9) m.sphere(x, 0.75, fence.z0 + 0.45, 0.6, x % 2 > 1 ? C.leaf : C.leafDark, MAT.leaf, 1.25, 0.14, x);
  for (let z = fence.z0 + 1.2; z < -1; z += 0.9) {
    m.sphere(fence.x0 + 0.45, 0.75, z, 0.6, z % 2 > 1 ? C.leaf : C.leafDark, MAT.leaf, 1.25, 0.14, z);
    m.sphere(fence.x1 - 0.45, 0.75, z, 0.6, z % 2 > 1 ? C.leafDark : C.leaf, MAT.leaf, 1.25, 0.14, z + 7);
  }
  // Trees, inside and beyond the fence.
  const tree = (x: number, z: number, s: number, seed: number) => {
    m.cylinder(x, z, gy, 2.2 * s, 0.13 * s, C.trunk, MAT.matte, 10, 0.08 * s);
    m.sphere(x, 3.0 * s, z, 1.5 * s, C.leafDark, MAT.leaf, 0.85, 0.16, seed);
    m.sphere(x + 0.7 * s, 3.5 * s, z + 0.3 * s, 1.1 * s, C.leaf, MAT.leaf, 0.9, 0.18, seed + 1);
    m.sphere(x - 0.6 * s, 3.7 * s, z - 0.4 * s, 1.0 * s, C.leaf, MAT.leaf, 0.9, 0.18, seed + 2);
  };
  tree(-2.2, -8.6, 1.15, 1);
  tree(12.9, -8.9, 1.0, 5);
  tree(12.6, 8.3, 1.1, 9);
  tree(-2.4, 10.6, 0.9, 13);
  const far: [number, number, number][] = [
    [-9, -16, 1.6], [-3, -18, 1.9], [4, -17, 1.5], [10, -19, 2.0], [17, -16, 1.7], [22, -10, 1.8], [22, -1, 1.5], [21, 8, 1.9],
    [-11, -6, 1.7], [-12, 3, 1.9], [-10, 12, 1.6], [3, 19, 1.8], [12, 18, 1.6], [-4, 18, 2.0],
  ];
  far.forEach(([x, z, s], i) => tree(x, z, s, 20 + i * 3));

  const rooms = ROOMS.filter((r) => r.interior).map((r) => [r.x0 + h, r.z0 + h, r.x1 - h, r.z1 - h] as [number, number, number, number]);

  return {
    opaque: new Float32Array(m.v),
    glass: new Float32Array(glass.v),
    blobs: new Float32Array(blobs.v),
    lamps: [
      { pos: [4.95, 1.45, 1.15], color: glow(1.6) },
      { pos: [8.4, 1.35, 4.2], color: glow(2.2) },
      { pos: [0.95, 0.85, 9.08], color: glow(0.9) },
      { pos: [3.85, 0.85, 9.08], color: glow(0.9) },
    ],
    rooms,
  };
}
