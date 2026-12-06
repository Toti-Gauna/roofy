import { hex, type Vec3 } from '@/lib/homes/math';
import { bounds, openingsOn, roomAt, toWorld, walls, WALL_T, type Home, type Item, type Opening, type Rect } from '@/lib/homes/model';

/**
 * A home as triangles: walls cut by their openings, floors, the roof, the furniture and the site around it. All of it
 * is boxes, cylinders and spheres built here, so the tour needs no model file and no image. Every vertex carries its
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
  facade: 14,
  terracotta: 15,
  concrete: 16,
} as const;

export const STRIDE = 10;

export class Mesh {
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

  /** An axis-aligned box. `skip` leaves faces out ('y0' for what stands on the floor); `top` colors the top face. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: Vec3, mat: number, skip = '', top?: Vec3) {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (z1 < z0) [z0, z1] = [z1, z0];
    if (!skip.includes('x1')) this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], col, mat);
    if (!skip.includes('x0')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, mat);
    if (!skip.includes('y1')) this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], top ?? col, top ? MAT.matte : mat);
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

  /** A sphere, squashed by `sy`, lumpy by `bumps` (leaves). */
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

export const C = {
  wall: hex('#ece6dc'),
  poche: hex('#3a3633'),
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
  navy: hex('#34425a'),
  cognac: hex('#8b5735'),
  rug: hex('#d6cab5'),
  rugDark: hex('#7d7468'),
  pot: hex('#a35b3e'),
  leaf: hex('#4b6a37'),
  leafDark: hex('#3d5a2e'),
  leafLight: hex('#6a8a3e'),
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
  brick: hex('#9c5a42'),
  concrete: hex('#a9a59f'),
  asphalt: hex('#4a4a4c'),
  terracottaTile: hex('#b0694a'),
  facadeA: hex('#cfc8bd'),
  facadeB: hex('#b9b3aa'),
  facadeC: hex('#8e8a84'),
  party: hex('#d3c4ad'),
  partyDark: hex('#a89a86'),
  partyWarm: hex('#c9a582'),
};

const tone = (key: string | undefined, fallback: Vec3): Vec3 => (key && key in C ? C[key as keyof typeof C] : fallback);

/** Warm light, as emitted radiance (linear, above 1 on purpose: the tone mapping rolls it off). */
export const glow = (k: number): Vec3 => [1.0 * k, 0.74 * k, 0.46 * k];

export interface Lamp {
  pos: Vec3;
  color: Vec3;
}

/** An item's local frame: x across its width (left to right seen from the front), z toward its front, y up. */
class Local {
  constructor(
    private m: Mesh,
    private it: Pick<Item, 'x' | 'z' | 'face'>,
  ) {}
  box(lx0: number, y0: number, lz0: number, lx1: number, y1: number, lz1: number, col: Vec3, mat: number, skip = '') {
    const [ax, az] = toWorld(this.it, lx0, lz0);
    const [bx, bz] = toWorld(this.it, lx1, lz1);
    this.m.box(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), col, mat, skip.includes('y0') ? 'y0' : '');
  }
  cyl(lx: number, lz: number, y0: number, y1: number, r: number, col: Vec3, mat: number, seg = 20, r1 = r) {
    const [x, z] = toWorld(this.it, lx, lz);
    this.m.cylinder(x, z, y0, y1, r, col, mat, seg, r1);
  }
  sphere(lx: number, y: number, lz: number, r: number, col: Vec3, mat: number, sy = 1, bumps = 0, seed = 1) {
    const [x, z] = toWorld(this.it, lx, lz);
    this.m.sphere(x, y, z, r, col, mat, sy, bumps, seed);
  }
  at(lx: number, lz: number): [number, number] {
    return toWorld(this.it, lx, lz);
  }
}

interface Ctx {
  m: Mesh;
  glass: Mesh;
  blob: (r: Rect, y?: number, pad?: number) => void;
  lamps: Lamp[];
  H: number;
}

function chair(L: Local, x: number, z: number, backZ: number, seat: Vec3, frame: Vec3) {
  L.box(x - 0.22, 0.43, z - 0.21, x + 0.22, 0.47, z + 0.21, seat, MAT.wood);
  for (const [dx, dz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) L.box(x + dx - 0.015, 0, z + dz - 0.015, x + dx + 0.015, 0.43, z + dz + 0.015, frame, MAT.matte, 'y0');
  L.box(x - 0.21, 0.47, z + backZ * 0.19 - 0.015, x + 0.21, 0.88, z + backZ * 0.19 + 0.015, frame, MAT.matte);
}

function lamp(L: Local, lx: number, lz: number, y: number, ctx: Ctx, k = 0.9) {
  L.cyl(lx, lz, y, y + 0.18, 0.07, C.porcelain, MAT.gloss, 16, 0.05);
  L.cyl(lx, lz, y + 0.16, y + 0.36, 0.14, glow(1.1), MAT.emissive, 20, 0.11);
  const [x, z] = L.at(lx, lz);
  ctx.lamps.push({ pos: [x, y + 0.3, z], color: glow(k) });
}

/** One piece of furniture. */
function item(it: Item, ctx: Ctx) {
  const L = new Local(ctx.m, it);
  const w = it.w / 2, d = it.d / 2;
  const rect = () => {
    const [ax, az] = L.at(-w, -d);
    const [bx, bz] = L.at(w, d);
    return { x0: Math.min(ax, bx), z0: Math.min(az, bz), x1: Math.max(ax, bx), z1: Math.max(az, bz) };
  };
  switch (it.type) {
    case 'rug':
      L.box(-w, 0, -d, w, 0.012, d, tone(it.tone, C.rug), MAT.fabric, 'y0');
      break;
    case 'sofa': {
      const body = tone(it.tone, C.linen);
      const shade: Vec3 = [body[0] * 0.8, body[1] * 0.8, body[2] * 0.8];
      L.box(-w + 0.03, 0, -d + 0.03, w - 0.03, 0.1, d - 0.03, C.black, MAT.matte, 'y0');
      L.box(-w, 0.1, -d, w, 0.4, d, shade, MAT.fabric);
      L.box(-w, 0.4, -d, w, 0.86, -d + 0.3, shade, MAT.fabric);
      L.box(-w, 0.4, -d + 0.3, -w + 0.2, 0.62, d, shade, MAT.fabric);
      L.box(w - 0.2, 0.4, -d + 0.3, w, 0.62, d, shade, MAT.fabric);
      L.box(-w + 0.22, 0.4, -d + 0.3, -0.01, 0.52, d - 0.02, body, MAT.fabric);
      L.box(0.01, 0.4, -d + 0.3, w - 0.22, 0.52, d - 0.02, body, MAT.fabric);
      L.box(-w + 0.25, 0.52, -d + 0.12, -0.03, 0.82, -d + 0.32, body, MAT.fabric);
      L.box(0.03, 0.52, -d + 0.12, w - 0.25, 0.82, -d + 0.32, body, MAT.fabric);
      L.box(-w + 0.24, 0.52, -d + 0.3, -w + 0.68, 0.86, -d + 0.46, C.terracotta, MAT.fabric);
      L.box(w - 0.68, 0.52, -d + 0.3, w - 0.24, 0.86, -d + 0.46, C.ochre, MAT.fabric);
      ctx.blob(rect());
      break;
    }
    case 'armchair': {
      const c = tone(it.tone, C.cognac);
      L.box(-w, 0.12, -d, w, 0.42, d, c, MAT.gloss);
      L.box(-w, 0.42, -d, w, 0.85, -d + 0.2, c, MAT.gloss);
      L.box(-w, 0.42, -d + 0.2, -w + 0.12, 0.62, d, c, MAT.gloss);
      L.box(w - 0.12, 0.42, -d + 0.2, w, 0.62, d, c, MAT.gloss);
      for (const [x, z] of [[-w + 0.05, -d + 0.05], [w - 0.05, -d + 0.05], [-w + 0.05, d - 0.05], [w - 0.05, d - 0.05]]) L.box(x - 0.02, 0, z - 0.02, x + 0.02, 0.12, z + 0.02, C.black, MAT.matte, 'y0');
      ctx.blob(rect());
      break;
    }
    case 'coffeeTable':
      L.box(-w, 0.34, -d, w, 0.39, d, C.walnut, MAT.wood);
      for (const [x, z] of [[-w + 0.06, -d + 0.06], [w - 0.06, -d + 0.06], [-w + 0.06, d - 0.06], [w - 0.06, d - 0.06]]) L.box(x - 0.02, 0, z - 0.02, x + 0.02, 0.34, z + 0.02, C.black, MAT.gloss, 'y0');
      L.box(-0.12, 0.39, -0.15, 0.13, 0.43, 0.1, C.ochre, MAT.matte);
      ctx.blob(rect(), 0.018, 0.12);
      break;
    case 'tvUnit': {
      L.box(-w + 0.02, 0, -d, w - 0.02, 0.12, d - 0.03, C.black, MAT.matte, 'y0');
      L.box(-w, 0.12, -d, w, 0.58, d, C.walnut, MAT.wood);
      const tw = Math.min(0.75, w - 0.1);
      L.box(-tw, 1.0, -d + 0.02, tw, 1.85, -d + 0.06, C.black, MAT.gloss);
      L.box(w - 0.4, 0.58, -0.1, w - 0.2, 0.86, 0.1, C.pot, MAT.gloss);
      ctx.blob(rect(), 0.016, 0.1);
      break;
    }
    case 'dining': {
      L.box(-w, 0.72, -d, w, 0.76, d, C.oak, MAT.wood);
      for (const [x, z] of [[-w + 0.1, -d + 0.1], [w - 0.1, -d + 0.1], [-w + 0.1, d - 0.1], [w - 0.1, d - 0.1]]) L.box(x - 0.03, 0, z - 0.03, x + 0.03, 0.72, z + 0.03, C.black, MAT.matte, 'y0');
      const n = Math.max(1, Math.round((it.w - 0.2) / 0.75));
      for (let i = 0; i < n; i++) {
        const x = -w + (it.w / n) * (i + 0.5);
        chair(L, x, -d - 0.25, -1, C.oakLight, C.black);
        chair(L, x, d + 0.25, 1, C.oakLight, C.black);
      }
      ctx.blob(rect(), 0.016, 0.3);
      break;
    }
    case 'outdoorDining': {
      L.box(-w, 0.72, -d, w, 0.76, d, C.deck, MAT.deck);
      for (const [x, z] of [[-w + 0.1, -d + 0.1], [w - 0.1, -d + 0.1], [-w + 0.1, d - 0.1], [w - 0.1, d - 0.1]]) L.box(x - 0.03, 0, z - 0.03, x + 0.03, 0.72, z + 0.03, C.frame, MAT.matte, 'y0');
      const n = Math.max(1, Math.round((it.w - 0.2) / 0.75));
      for (let i = 0; i < n; i++) {
        const x = -w + (it.w / n) * (i + 0.5);
        chair(L, x, -d - 0.3, -1, C.oakLight, C.frame);
        chair(L, x, d + 0.3, 1, C.oakLight, C.frame);
      }
      ctx.blob(rect(), 0.006, 0.3);
      break;
    }
    case 'pendant': {
      L.cyl(0, 0, 1.72, ctx.H, 0.006, C.black, MAT.matte, 6);
      L.cyl(0, 0, 1.5, 1.74, 0.3, C.black, MAT.gloss, 28, 0.06);
      L.box(-0.2, 1.49, -0.2, 0.2, 1.5, 0.2, glow(1.8), MAT.emissive);
      const [x, z] = L.at(0, 0);
      ctx.lamps.push({ pos: [x, 1.35, z], color: glow(2.0) });
      break;
    }
    case 'bedDouble':
    case 'bedSingle': {
      const single = it.type === 'bedSingle';
      L.box(-w, 0.12, -d, w, 0.32, d, C.oakLight, MAT.wood);
      L.box(-w - 0.05, 0, -d, w + 0.05, single ? 0.95 : 1.2, -d + 0.1, single ? C.navy : C.headboard, MAT.fabric, 'y0');
      L.box(-w + 0.05, 0.32, -d + 0.1, w - 0.05, 0.55, d - 0.05, C.sheet, MAT.fabric);
      L.box(-w + 0.01, 0.42, -d + it.d * 0.33, w - 0.01, 0.6, d - 0.03, C.duvet, MAT.fabric);
      L.box(-w - 0.01, 0.42, d - 0.42, w + 0.01, 0.63, d - 0.01, single ? C.ochre : C.sage, MAT.fabric);
      if (single) L.box(-w + 0.12, 0.55, -d + 0.14, w - 0.12, 0.72, -d + 0.5, C.white, MAT.fabric);
      else {
        L.box(-w + 0.15, 0.55, -d + 0.14, -0.05, 0.72, -d + 0.52, C.white, MAT.fabric);
        L.box(0.05, 0.55, -d + 0.14, w - 0.15, 0.72, -d + 0.52, C.white, MAT.fabric);
        L.box(-0.45, 0.58, -d + 0.5, 0.45, 0.8, -d + 0.62, C.terracotta, MAT.fabric);
      }
      ctx.blob(rect());
      break;
    }
    case 'nightstand':
      L.box(-w, 0, -d, w, 0.5, d, C.oakLight, MAT.wood, 'y0');
      L.box(-w + 0.02, 0.24, d, w - 0.02, 0.245, d + 0.01, C.black, MAT.matte);
      lamp(L, 0, -0.03, 0.5, ctx);
      ctx.blob(rect(), 0.016, 0.1);
      break;
    case 'wardrobe': {
      L.box(-w, 0, -d, w, 2.4, d, C.cabinetLight, MAT.matte, 'y0');
      const doors = Math.max(1, Math.round(it.w / 0.58));
      for (let i = 1; i < doors; i++) {
        const x = -w + (it.w / doors) * i;
        L.box(x - 0.004, 0.02, d, x + 0.004, 2.38, d + 0.006, C.linenDark, MAT.matte);
      }
      for (let i = 0; i < doors; i += 2) {
        const x = -w + (it.w / doors) * (i + 1);
        if (i + 1 >= doors) break;
        L.box(x - 0.06, 1.0, d + 0.006, x - 0.045, 1.4, d + 0.03, C.black, MAT.gloss);
        L.box(x + 0.045, 1.0, d + 0.006, x + 0.06, 1.4, d + 0.03, C.black, MAT.gloss);
      }
      L.box(-w, 2.4, -d, w, ctx.H + 0.05, d + 0.02, C.wall, MAT.plaster);
      break;
    }
    case 'desk':
      L.box(-w, 0.72, -d, w, 0.76, d, C.oakLight, MAT.wood);
      for (const [x, z] of [[-w + 0.04, -d + 0.04], [w - 0.04, -d + 0.04], [-w + 0.04, d - 0.04], [w - 0.04, d - 0.04]]) L.box(x - 0.02, 0, z - 0.02, x + 0.02, 0.72, z + 0.02, C.black, MAT.matte, 'y0');
      L.box(-0.2, 0.76, -0.12, 0.2, 0.78, 0.14, C.steel, MAT.gloss);
      L.box(-0.2, 0.78, -0.13, 0.2, 1.0, -0.12, C.black, MAT.gloss);
      chair(L, 0, d + 0.3, 1, C.navy, C.black);
      lamp(L, w - 0.18, -d + 0.15, 0.76, ctx, 0.6);
      ctx.blob(rect(), 0.016, 0.2);
      break;
    case 'shelf': {
      L.box(-w, 0, -d, -w + 0.03, 2.0, d, C.oakLight, MAT.wood, 'y0');
      L.box(w - 0.03, 0, -d, w, 2.0, d, C.oakLight, MAT.wood, 'y0');
      const tones = [C.terracotta, C.navy, C.ochre, C.sage, C.white, C.cognac];
      for (let k = 0; k < 5; k++) {
        const y = 0.05 + k * 0.48;
        L.box(-w + 0.03, y, -d, w - 0.03, y + 0.03, d, C.oakLight, MAT.wood);
        if (k === 4) continue;
        let x = -w + 0.06;
        let i = k * 3;
        while (x < w - 0.12) {
          const bw = 0.03 + ((i * 37) % 5) * 0.012;
          const bh = 0.24 + ((i * 53) % 4) * 0.04;
          L.box(x, y + 0.03, -d + 0.04, x + bw, y + 0.03 + bh, d - 0.03, tones[i % tones.length], MAT.matte);
          x += bw + 0.006;
          i++;
          if (i % 9 === 0) x += 0.18;
        }
      }
      ctx.blob(rect(), 0.016, 0.1);
      break;
    }
    case 'kitchenRun': {
      L.box(-w + 0.04, 0, -d, w - 0.04, 0.1, d - 0.04, C.black, MAT.matte, 'y0');
      L.box(-w, 0.1, -d, w, 0.88, d, C.cabinet, MAT.matte);
      L.box(-w - 0.01, 0.88, -d, w + 0.01, 0.92, d + 0.02, C.counter, MAT.stone);
      for (let x = -w + 0.6; x < w - 0.05; x += 0.6) L.box(x - 0.004, 0.12, d, x + 0.004, 0.86, d + 0.01, C.black, MAT.matte);
      L.box(-w, 0.92, -d, w, 1.5, -d + 0.015, C.white, MAT.tileSmall);
      if (it.sink !== undefined) {
        const x = -w + it.sink;
        L.box(x - 0.35, 0.86, -0.2, x + 0.35, 0.925, 0.2, C.steel, MAT.gloss);
        L.cyl(x, -d + 0.08, 0.92, 1.25, 0.014, C.black, MAT.gloss, 8);
        L.box(x - 0.015, 1.21, -d + 0.08, x + 0.015, 1.24, -d + 0.27, C.black, MAT.gloss);
      }
      if (it.cooktop !== undefined) {
        const x = -w + it.cooktop;
        L.box(x - 0.3, 0.92, -0.24, x + 0.3, 0.93, 0.24, C.black, MAT.gloss);
      }
      break;
    }
    case 'uppers': {
      L.box(-w, 1.5, -d, w, 2.3, d, C.cabinetLight, MAT.matte);
      for (let x = -w + 0.6; x < w - 0.05; x += 0.6) L.box(x - 0.004, 1.52, d, x + 0.004, 2.28, d + 0.006, C.linenDark, MAT.matte);
      break;
    }
    case 'fridge':
      L.box(-w, 0, -d, w, 2.05, d, C.steel, MAT.gloss, 'y0');
      L.box(w - 0.1, 0.9, d, w - 0.07, 1.6, d + 0.03, C.black, MAT.gloss);
      break;
    case 'island':
      L.box(-w + 0.07, 0.1, -d + 0.05, w - 0.07, 0.88, d - 0.05, C.cabinet, MAT.matte);
      L.box(-w, 0.88, -d, w, 0.93, d, C.counter, MAT.stone);
      L.box(-w, 0, -d, -w + 0.05, 0.88, d, C.counter, MAT.stone, 'y0');
      L.box(w - 0.05, 0, -d, w, 0.88, d, C.counter, MAT.stone, 'y0');
      L.sphere(-0.3, 0.99, 0, 0.09, C.ochre, MAT.matte, 0.6);
      L.sphere(-0.14, 0.99, 0.07, 0.07, C.terracotta, MAT.matte, 0.7);
      ctx.blob(rect());
      break;
    case 'vanity':
      L.box(-w, 0.32, -d, w, 0.84, d - 0.02, C.oakLight, MAT.wood);
      L.box(-w - 0.02, 0.84, -d, w + 0.02, 0.88, d, C.counter, MAT.stone);
      L.box(-0.3, 0.88, -d + 0.1, 0.3, 1.0, d - 0.05, C.white, MAT.gloss);
      L.cyl(0, -d + 0.04, 1.0, 1.22, 0.012, C.black, MAT.gloss, 8);
      L.box(-0.01, 1.18, -d + 0.04, 0.01, 1.2, -d + 0.14, C.black, MAT.gloss);
      L.box(-w + 0.1, 1.1, -d, w - 0.1, 2.0, -d + 0.025, [0.4, 0.42, 0.44], MAT.mirror);
      ctx.blob(rect(), 0.016, 0.1);
      break;
    case 'toilet':
      L.box(-0.19, 0.38, -d, 0.19, 0.84, -d + 0.2, C.white, MAT.gloss);
      L.cyl(0, d - 0.21, 0, 0.42, 0.19, C.white, MAT.gloss, 24, 0.2);
      ctx.blob(rect(), 0.016, 0.1);
      break;
    case 'shower':
      L.box(-w, 0, -d, w, 0.006, d, C.showerTile, MAT.tileSmall, 'y0');
      L.box(-w, 0, -d, w, 2.1, -d + 0.012, C.showerTile, MAT.tileSmall, 'y0');
      {
        const gx = -w + it.w * 0.58;
        new Local(ctx.glass, it).box(-w, 0.02, d - 0.008, gx, 2.0, d + 0.008, [0, 0, 0], 0);
        L.box(gx, 0, d - 0.02, gx + 0.02, 2.0, d + 0.02, C.black, MAT.gloss, 'y0');
        L.cyl(w - 0.4, -d + 0.12, 2.0, 2.04, 0.11, C.black, MAT.gloss);
        L.box(w - 0.42, 2.04, -d, w - 0.38, 2.06, -d + 0.12, C.black, MAT.gloss);
      }
      break;
    case 'tub':
      L.box(-w, 0, -d, w, 0.55, d, C.white, MAT.gloss, 'y0');
      L.box(-w + 0.07, 0.551, -d + 0.07, w - 0.07, 0.552, d - 0.07, [0.62, 0.74, 0.78], MAT.gloss);
      L.cyl(w - 0.12, -d + 0.03, 0.55, 0.75, 0.014, C.black, MAT.gloss, 8);
      ctx.blob(rect(), 0.016, 0.1);
      break;
    case 'plant':
      L.cyl(0, 0, 0, 0.5, 0.2, C.pot, MAT.matte, 20, 0.24);
      L.sphere(0, 0.95, 0, 0.32, C.leaf, MAT.leaf, 1.3, 0.12, it.x);
      L.sphere(-0.12, 1.35, 0.05, 0.26, C.leafDark, MAT.leaf, 1.2, 0.15, it.z);
      L.sphere(0.1, 1.25, -0.09, 0.22, C.leaf, MAT.leaf, 1.1, 0.15, it.x + it.z);
      ctx.blob(rect(), 0.016, 0.1);
      break;
    case 'floorLamp': {
      L.cyl(0, 0, 0, 0.03, 0.16, C.black, MAT.gloss);
      L.cyl(0, 0, 0.03, 1.38, 0.014, C.black, MAT.gloss, 8);
      L.cyl(0, 0, 1.32, 1.62, 0.2, glow(0.85), MAT.emissive, 24, 0.15);
      const [x, z] = L.at(0, 0);
      ctx.lamps.push({ pos: [x, 1.45, z], color: glow(1.5) });
      break;
    }
    case 'art': {
      const h = Math.min(0.9, it.w * 0.47);
      const y0 = 1.25;
      const accent = tone(it.tone, C.terracotta);
      L.box(-w, y0, -d, w, y0 + h, d, C.black, MAT.matte);
      L.box(-w + 0.05, y0 + 0.05, d, w - 0.05, y0 + h - 0.05, d + 0.006, C.canvas, MAT.matte);
      L.box(-w + 0.2, y0 + 0.17, d + 0.006, -w + it.w * 0.45, y0 + h - 0.19, d + 0.011, accent, MAT.matte);
      L.box(-w + it.w * 0.37, y0 + 0.11, d + 0.011, w - 0.15, y0 + h * 0.45, d + 0.016, C.sage, MAT.matte);
      L.box(w - it.w * 0.37, y0 + h * 0.52, d + 0.011, w - 0.2, y0 + h - 0.14, d + 0.016, C.ochre, MAT.matte);
      break;
    }
    case 'lounger':
      L.box(-w, 0, -d, w, 0.28, d, C.white, MAT.matte, 'y0');
      L.box(-w + 0.04, 0.28, -d + 0.55, w - 0.04, 0.36, d - 0.05, C.linen, MAT.fabric);
      L.box(-w + 0.04, 0.3, -d + 0.05, w - 0.04, 0.75, -d + 0.6, C.linen, MAT.fabric);
      ctx.blob(rect(), 0.006, 0.15);
      break;
    case 'planter':
      L.box(-w, 0, -d, w, 0.55, d, C.fascia, MAT.matte, 'y0');
      L.sphere(0, 0.75, 0, Math.min(w, d) * 1.2, C.leaf, MAT.leaf, 0.9, 0.18, it.x + 1);
      break;
    case 'bbq': {
      L.box(-w, 0, -d, w, 0.85, d, C.brick, MAT.tile, 'y0');
      L.box(-w + 0.08, 0.85, -d + 0.05, w - 0.08, 0.9, d - 0.05, C.black, MAT.gloss);
      L.box(-w, 0.9, -d, -w + 0.12, 1.6, d, C.brick, MAT.tile);
      L.box(w - 0.12, 0.9, -d, w, 1.6, d, C.brick, MAT.tile);
      L.box(-w, 0.9, -d, w, 1.6, -d + 0.12, C.brick, MAT.tile);
      L.box(-w, 1.6, -d, w, 1.9, d, C.brick, MAT.tile);
      L.box(-0.2, 1.9, -d + 0.05, 0.2, 3.2, -d + 0.4, C.brick, MAT.tile);
      ctx.blob(rect(), 0.016, 0.15);
      break;
    }
    case 'bench':
      L.box(-w, 0.42, -d, w, 0.46, d, C.deck, MAT.deck);
      L.box(-w + 0.05, 0, -d + 0.03, -w + 0.09, 0.42, d - 0.03, C.frame, MAT.matte, 'y0');
      L.box(w - 0.09, 0, -d + 0.03, w - 0.05, 0.42, d - 0.03, C.frame, MAT.matte, 'y0');
      ctx.blob(rect(), 0.016, 0.1);
      break;
    case 'washer':
      L.box(-w, 0, -d, w, 0.85, d, C.white, MAT.gloss, 'y0');
      L.box(-0.2, 0.25, d, 0.2, 0.65, d + 0.02, C.frame, MAT.gloss);
      break;
  }
}

function tree(m: Mesh, x: number, z: number, s: number, seed: number, y0 = -0.02, poplar = false) {
  const b = y0 + 0.02;
  if (poplar) {
    m.cylinder(x, z, y0, b + 2.0 * s, 0.11 * s, C.trunk, MAT.matte, 10, 0.06 * s);
    m.sphere(x, b + 3.6 * s, z, 0.95 * s, C.leafLight, MAT.leaf, 2.6, 0.12, seed);
    m.sphere(x + 0.2 * s, b + 5.2 * s, z, 0.7 * s, C.leaf, MAT.leaf, 2.2, 0.12, seed + 1);
    return;
  }
  m.cylinder(x, z, y0, b + 2.2 * s, 0.13 * s, C.trunk, MAT.matte, 10, 0.08 * s);
  m.sphere(x, b + 3.0 * s, z, 1.5 * s, C.leafDark, MAT.leaf, 0.85, 0.16, seed);
  m.sphere(x + 0.7 * s, b + 3.5 * s, z + 0.3 * s, 1.1 * s, C.leaf, MAT.leaf, 0.9, 0.18, seed + 1);
  m.sphere(x - 0.6 * s, b + 3.7 * s, z - 0.4 * s, 1.0 * s, C.leaf, MAT.leaf, 0.9, 0.18, seed + 2);
}

/** A deterministic pseudo-random number in [0, 1) for a seed: the same city every time. */
const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface SceneData {
  opaque: Float32Array;
  /** The ceilings and the roof (and what stands above the home): hidden in the cut-away model. */
  roof: Float32Array;
  glass: Float32Array;
  /** Soft contact shadows under the furniture: the color slots carry the quad's local uv. */
  blobs: Float32Array;
  lamps: Lamp[];
  /** Inner bounds of the interior rooms (x0, z0, x1, z1): what counts as inside. */
  inside: [number, number, number, number][];
  /** Zones for the corners' soft shadow. */
  ao: [number, number, number, number][];
  /** How far (m) the view stays clear before the haze. */
  fog: number;
  /** What the sun's shadow map has to cover. */
  shadowBox: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
}

export function buildScene(home: Home): SceneData {
  const m = new Mesh();
  const roof = new Mesh();
  const glass = new Mesh();
  const blobs = new Mesh();
  const lamps: Lamp[] = [];
  const H = home.wallH;
  const h = WALL_T / 2;
  const box = bounds(home);
  const interior = home.rooms.filter((r) => r.interior);

  const blob = (r: Rect, y = 0.016, pad = 0.18) => {
    const a = [r.x0 - pad, r.z0 - pad, r.x1 + pad, r.z1 + pad];
    const corners: [number, number, number, number][] = [
      [a[0], a[1], -1, -1],
      [a[0], a[3], -1, 1],
      [a[2], a[3], 1, 1],
      [a[2], a[1], 1, -1],
    ];
    for (const idx of [0, 1, 2, 0, 2, 3]) {
      const [x, z, u, v] = corners[idx];
      blobs.v.push(x, y, z, 0, 1, 0, u, v, 0, 0);
    }
  };
  const ctx: Ctx = { m, glass, blob, lamps, H };

  // ---- Floors ------------------------------------------------------------------------------------
  const floorMat = { wood: MAT.wood, tile: MAT.tile, tileSmall: MAT.tileSmall, deck: MAT.deck, terracotta: MAT.terracotta, concrete: MAT.concrete, grass: MAT.grass };
  const floorCol = { wood: C.oak, tile: C.porcelain, tileSmall: C.bathFloor, deck: C.deck, terracotta: C.terracottaTile, concrete: C.concrete, grass: C.grass };
  for (const r of home.rooms) {
    if (r.floor === 'grass') continue;
    const pad = r.interior ? 0 : 0;
    m.box(r.x0 - pad, -0.12, r.z0 - pad, r.x1 + pad, 0, r.z1 + pad, floorCol[r.floor], floorMat[r.floor], 'y0');
  }

  // ---- Roof: one slab per roofed room, the ceiling inside and the roof outside --------------------
  const garden = home.site.kind === 'garden';
  const roofed = home.rooms.filter((r) => r.interior || r.covered);
  const underRoof = (x: number, z: number) => roofed.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  /** Whether any part of a room's side faces the open air (then the roof overhangs it). */
  const outerSide = (r: Rect, side: 'x0' | 'x1' | 'z0' | 'z1') => {
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const x = side === 'x0' ? r.x0 - 0.2 : side === 'x1' ? r.x1 + 0.2 : r.x0 + (r.x1 - r.x0) * t;
      const z = side === 'z0' ? r.z0 - 0.2 : side === 'z1' ? r.z1 + 0.2 : r.z0 + (r.z1 - r.z0) * t;
      if (!underRoof(x, z)) return true;
    }
    return false;
  };
  for (const r of roofed) {
    // Galleries sit a little lower than the house's roof, so their faces never share a plane with it.
    const base = garden ? (r.covered ? 0.25 : 0.4) : home.site.kind === 'ph' ? 0.05 : h;
    const lift = r.covered ? -0.04 : 0;
    const o = (side: 'x0' | 'x1' | 'z0' | 'z1') => (outerSide(r, side) ? base : 0);
    const [ox0, ox1, oz0, oz1] = [o('x0'), o('x1'), o('z0'), o('z1')];
    roof.box(r.x0 - ox0, H + lift, r.z0 - oz0, r.x1 + ox1, H + 0.3 + lift, r.z1 + oz1, C.ceiling, MAT.matte);
    if (garden || r.covered) {
      const f = (v: number) => (v > 0 ? v + 0.05 : 0);
      roof.box(r.x0 - f(ox0), H + 0.3 + lift, r.z0 - f(oz0), r.x1 + f(ox1), H + 0.42 + lift, r.z1 + f(oz1), C.fascia, MAT.matte, 'y0');
    }
    if (r.covered) {
      // Posts along the open sides, about every 3.2 m.
      const posts = new Set<string>();
      const post = (x: number, z: number) => {
        const key = `${x.toFixed(2)}:${z.toFixed(2)}`;
        if (posts.has(key)) return;
        posts.add(key);
        m.box(x - 0.07, 0, z - 0.07, x + 0.07, H + lift, z + 0.07, C.fascia, MAT.matte, 'y0');
      };
      const along = (a: number, b: number, at: (t: number) => [number, number]) => {
        const n = Math.max(1, Math.round((b - a) / 3.2));
        for (let i = 0; i <= n; i++) post(...at(a + ((b - a) * i) / n));
      };
      const i = 0.12;
      if (ox0) along(r.z0 + i, r.z1 - (oz1 ? i : 0.3), (z) => [r.x0 + i, z]);
      if (ox1) along(r.z0 + i, r.z1 - (oz1 ? i : 0.3), (z) => [r.x1 - i, z]);
      if (oz0) along(r.x0 + i, r.x1 - i, (x) => [x, r.z0 + i]);
      if (oz1) along(r.x0 + i, r.x1 - i, (x) => [x, r.z1 - i]);
    }
  }
  // Recessed lights, about every 2.2 m.
  for (const r of interior) {
    const nx = Math.max(1, Math.round((r.x1 - r.x0) / 2.4));
    const nz = Math.max(1, Math.round((r.z1 - r.z0) / 2.4));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = r.x0 + ((r.x1 - r.x0) / nx) * (i + 0.5);
        const z = r.z0 + ((r.z1 - r.z0) / nz) * (j + 0.5);
        roof.box(x - 0.06, H - 0.006, z - 0.06, x + 0.06, H, z + 0.06, glow(2.2), MAT.emissive, 'y1');
      }
  }

  // ---- Walls, cut by their openings --------------------------------------------------------------
  const isInterior = (x: number, z: number) => roomAt(home, x, z)?.interior ?? false;
  const outer = (o: Opening) => {
    const mid = (o.from + o.to) / 2;
    const [ax, az, bx, bz] = o.axis === 'x' ? [mid, o.at - 0.2, mid, o.at + 0.2] : [o.at - 0.2, mid, o.at + 0.2, mid];
    return !(isInterior(ax, az) && isInterior(bx, bz));
  };
  for (const w of walls(home)) {
    const holes = openingsOn(home, w);
    const piece = (a: number, b: number, y0: number, y1: number) => {
      if (b - a < 0.001 || y1 - y0 < 0.001) return;
      // Full-height pieces go into the slab, so no seam of sky shows where the wall meets the ceiling.
      const top = y1 >= H ? H + 0.1 : y1;
      if (w.axis === 'x') m.box(a, y0, w.at - h, b, top, w.at + h, C.wall, MAT.plaster, '', C.poche);
      else m.box(w.at - h, y0, a, w.at + h, top, b, C.wall, MAT.plaster, '', C.poche);
    };
    let cursor = w.from - h;
    for (const o of holes) {
      piece(cursor, o.from, 0, H);
      // Sills and lintels reach 3 mm into their neighbors: no hairline crack where they meet.
      piece(o.from - 0.003, o.to + 0.003, 0, o.bottom);
      piece(o.from - 0.003, o.to + 0.003, o.top, H);
      cursor = o.to;
    }
    piece(cursor, w.to + h, 0, H);
  }

  const along = (o: Opening, a: number, b: number, y0: number, y1: number, d0: number, d1: number, col: Vec3, mat: number, target = m) => {
    if (o.axis === 'x') target.box(a, y0, o.at + d0, b, y1, o.at + d1, col, mat);
    else target.box(o.at + d0, y0, a, o.at + d1, y1, b, col, mat);
  };
  for (const o of home.openings) {
    const f = 0.045;
    const framed = o.kind === 'window' || (o.kind === 'open' && outer(o) && o.top < H - 0.05);
    if (framed) {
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
      // The leaf, open at 90° into its side.
      const leaf = o.to - o.from - 0.08;
      const sgn = o.swing === '-' ? -1 : 1;
      const [p0, p1] = o.hinge === 'to' ? [o.to - 0.08, o.to - 0.04] : [o.from + 0.04, o.from + 0.08];
      const [q0, q1] = sgn > 0 ? [o.at + h, o.at + h + leaf] : [o.at - h - leaf, o.at - h];
      if (o.axis === 'x') m.box(p0, 0.01, q0, p1, o.top - 0.05, q1, C.oakLight, MAT.wood);
      else m.box(q0, 0.01, p0, q1, o.top - 0.05, p1, C.oakLight, MAT.wood);
    }
  }

  // ---- Furniture ---------------------------------------------------------------------------------
  for (const it of home.items) item(it, ctx);

  // ---- Site ----------------------------------------------------------------------------------------
  const site = home.site;
  let shadowBox = { x0: box.x0 - 3, x1: box.x1 + 3, y0: -0.5, y1: H + 2, z0: box.z0 - 3, z1: box.z1 + 3 };
  if (site.kind === 'garden') {
    const G = { x0: -40, z0: -45, x1: 55, z1: 45 };
    const gy0 = -0.4, gy = -0.02;
    const pool = site.pool;
    if (pool) {
      const cp = 0.35;
      m.box(G.x0, gy0, G.z0, G.x1, gy, pool.z0 - cp, C.grass, MAT.grass);
      m.box(G.x0, gy0, pool.z1 + cp, G.x1, gy, G.z1, C.grass, MAT.grass);
      m.box(G.x0, gy0, pool.z0 - cp, pool.x0 - cp, gy, pool.z1 + cp, C.grass, MAT.grass);
      m.box(pool.x1 + cp, gy0, pool.z0 - cp, G.x1, gy, pool.z1 + cp, C.grass, MAT.grass);
      m.box(pool.x0 - cp, -0.12, pool.z0 - cp, pool.x1 + cp, 0.03, pool.z0, C.coping, MAT.stone);
      m.box(pool.x0 - cp, -0.12, pool.z1, pool.x1 + cp, 0.03, pool.z1 + cp, C.coping, MAT.stone);
      m.box(pool.x0 - cp, -0.12, pool.z0, pool.x0, 0.03, pool.z1, C.coping, MAT.stone);
      m.box(pool.x1, -0.12, pool.z0, pool.x1 + cp, 0.03, pool.z1, C.coping, MAT.stone);
      m.quad([pool.x0, -0.09, pool.z0], [pool.x0, -0.09, pool.z1], [pool.x1, -0.09, pool.z1], [pool.x1, -0.09, pool.z0], [0, 1, 0], C.water, MAT.water);
    } else m.box(G.x0, gy0, G.z0, G.x1, gy, G.z1, C.grass, MAT.grass);
    if (site.deck) m.box(site.deck.x0 - 0.2, -0.14, site.deck.z0, site.deck.x1 + 0.2, 0, site.deck.z1 - h, C.deck, MAT.deck, 'y0');
    const lot = site.lot;
    const fh = 1.9;
    m.box(lot.x0, gy0, lot.z0 - 0.2, lot.x1, fh, lot.z0, C.fence, MAT.plaster);
    m.box(lot.x0 - 0.2, gy0, lot.z0, lot.x0, fh, lot.z1, C.fence, MAT.plaster);
    m.box(lot.x1, gy0, lot.z0, lot.x1 + 0.2, fh, lot.z1, C.fence, MAT.plaster);
    m.box(lot.x0, gy0, lot.z1, lot.x1, fh, lot.z1 + 0.2, C.fence, MAT.plaster);
    for (let x = lot.x0 + 0.6; x < lot.x1; x += 0.9) m.sphere(x, 0.75, lot.z0 + 0.45, 0.6, x % 2 > 1 ? C.leaf : C.leafDark, MAT.leaf, 1.25, 0.14, x);
    for (let z = lot.z0 + 1.2; z < box.z0 - 1; z += 0.9) {
      m.sphere(lot.x0 + 0.45, 0.75, z, 0.6, z % 2 > 1 ? C.leaf : C.leafDark, MAT.leaf, 1.25, 0.14, z);
      m.sphere(lot.x1 - 0.45, 0.75, z, 0.6, z % 2 > 1 ? C.leafDark : C.leaf, MAT.leaf, 1.25, 0.14, z + 7);
    }
    site.trees.forEach((t, i) => tree(m, t.x, t.z, t.s, 1 + i * 4, -0.02, t.poplar));
    const cx = (lot.x0 + lot.x1) / 2, cz = (lot.z0 + lot.z1) / 2;
    const R = Math.max(lot.x1 - lot.x0, lot.z1 - lot.z0) / 2 + 6;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rnd(i) * 0.3;
      tree(m, cx + Math.cos(a) * (R + rnd(i + 5) * 6), cz + Math.sin(a) * (R + rnd(i + 9) * 6), 1.5 + rnd(i + 2) * 0.6, 20 + i * 3);
    }
    shadowBox = { x0: lot.x0 - 1, x1: lot.x1 + 1, y0: -0.5, y1: 7, z0: lot.z0 - 1, z1: lot.z1 + 1 };
  } else if (site.kind === 'city') {
    const y = -site.height;
    m.box(-200, y - 0.5, -200, 200, y, 200, C.asphalt, MAT.concrete);
    // The building: below the apartment and above it (that part goes with the roof, hidden in the cut-away model).
    const bx = { x0: box.x0 - 4, x1: box.x1 + 4, z0: box.z0, z1: box.z1 + 6 };
    const slabUnder = (r: Rect) => m.box(r.x0, y, r.z0, r.x1, -0.12, r.z1, C.facadeA, MAT.facade);
    slabUnder({ x0: box.x0 - h, x1: box.x1 + h, z0: (site.balcony?.z1 ?? box.z0) - h, z1: box.z1 + h });
    m.box(bx.x0, y, bx.z0 + 0.2, box.x0 - h - 0.02, H + 0.3, bx.z1, C.facadeA, MAT.facade);
    m.box(box.x1 + h + 0.02, y, bx.z0 + 0.2, bx.x1, H + 0.3, bx.z1, C.facadeA, MAT.facade);
    roof.box(bx.x0, H + 0.3, bx.z0 + 0.2, bx.x1, H + 0.3 + 3 * 2.9, bx.z1, C.facadeA, MAT.facade);
    if (site.balcony) {
      const b = site.balcony;
      m.box(b.x0, -0.32, b.z0, b.x1, -0.12, b.z1, C.white, MAT.matte);
      const rail = (x0: number, z0: number, x1: number, z1: number) => {
        glass.box(x0, 0.02, z0, x1, 1.02, z1, [0, 0, 0], 0);
        m.box(Math.min(x0, x1) - 0.02, 1.02, Math.min(z0, z1) - 0.02, Math.max(x0, x1) + 0.02, 1.06, Math.max(z0, z1) + 0.02, C.frame, MAT.gloss);
      };
      rail(b.x0, b.z0, b.x1, b.z0 + 0.02);
      rail(b.x0, b.z0, b.x0 + 0.02, b.z1);
      rail(b.x1 - 0.02, b.z0, b.x1, b.z1);
    }
    // The city around: blocks of towers with lit windows, a park and a river to the north.
    const cx = (box.x0 + box.x1) / 2;
    m.box(-400, y + 0.02, -420, 400, y + 0.03, -150, C.water, MAT.water);
    for (let i = 0; i < 150; i++) {
      const a = rnd(i) * Math.PI * 2;
      const dist = 34 + rnd(i + 100) * 110;
      const x = cx + Math.cos(a) * dist;
      const z = box.z0 + Math.sin(a) * dist * 0.9;
      if (z < -140) continue;
      const w = 10 + rnd(i + 3) * 14, d = 10 + rnd(i + 4) * 14;
      // To the north (the balcony's view) the blocks stay low, down to the river; towers stand to the sides and behind.
      const north = z < box.z0 - 12 && Math.abs(x - cx) < dist * 0.8;
      const ht = north ? 6 + rnd(i + 5) * 12 : 14 + rnd(i + 5) * (dist < 60 ? 34 : 64);
      const col = [C.facadeA, C.facadeB, C.facadeC][i % 3];
      m.box(x - w / 2, y, z - d / 2, x + w / 2, y + ht, z + d / 2, col, MAT.facade, 'y0');
    }
    for (let i = 0; i < 26; i++) {
      const x = cx - 60 + rnd(i + 300) * 120;
      const z = box.z0 - 30 - rnd(i + 400) * 40;
      tree(m, x, z, 1.6 + rnd(i) * 0.6, 50 + i, y);
    }
    shadowBox = { x0: bx.x0 - 1, x1: bx.x1 + 1, y0: -1, y1: H + 1, z0: (site.balcony?.z0 ?? box.z0) - 2, z1: bx.z1 + 1 };
  } else {
    // PH: a deep lot between party walls, the street in front, neighbors all around.
    const lot = site.lot;
    m.box(-60, -0.5, -60, 70, -0.14, 80, C.concrete, MAT.concrete);
    const mh = 3.9;
    m.box(lot.x0 - 0.3, -0.12, lot.z0, lot.x0 - h + 0.001, mh, lot.z1, C.party, MAT.plaster);
    m.box(lot.x1 + h - 0.001, -0.12, lot.z0, lot.x1 + 0.3, mh, lot.z1, C.party, MAT.plaster);
    m.box(lot.x0 - 0.3, -0.12, lot.z1, lot.x1 + 0.3, mh, lot.z1 + 0.3, C.party, MAT.plaster);
    m.box(lot.x0 - 6, -0.14, lot.z0 - 2.6, lot.x1 + 6, -0.02, lot.z0, C.concrete, MAT.tile);
    m.box(lot.x0 - 60, -0.3, lot.z0 - 10.5, lot.x1 + 60, -0.13, lot.z0 - 2.6, C.asphalt, MAT.concrete);
    const neighbors: [number, number, number, number, number][] = [
      [lot.x0 - 9, lot.z0, lot.x0 - 0.3, lot.z1 + 2, 7.5],
      [lot.x1 + 0.3, lot.z0, lot.x1 + 9.5, lot.z0 + 12, 13],
      [lot.x1 + 0.3, lot.z0 + 12, lot.x1 + 9.5, lot.z1 + 2, 5.8],
      [lot.x0 - 9, lot.z1 + 0.3, lot.x1 + 9.5, lot.z1 + 10, 10],
      [lot.x0 - 16, lot.z0 - 24, lot.x0 + 2, lot.z0 - 10.5, 18],
      [lot.x0 + 2.4, lot.z0 - 22, lot.x1 + 4, lot.z0 - 10.5, 9],
      [lot.x1 + 4.4, lot.z0 - 24, lot.x1 + 20, lot.z0 - 10.5, 24],
    ];
    const tones = [C.brick, C.partyDark, C.facadeB, C.partyWarm];
    neighbors.forEach(([x0, z0, x1, z1, ht], i) => m.box(x0, -0.14, z0, x1, ht, z1, i < 4 ? tones[i] : [C.facadeA, C.facadeB, C.facadeC][i % 3], i < 4 ? MAT.plaster : MAT.facade, 'y0'));
    for (let x = lot.x0 - 5; x < lot.x1 + 6; x += 6) tree(m, x, lot.z0 - 2.2, 1.1, x, -0.02);
    site.trees.forEach((t, i) => tree(m, t.x, t.z, t.s, 3 + i, 0));
    shadowBox = { x0: lot.x0 - 2, x1: lot.x1 + 2, y0: -0.5, y1: 6, z0: lot.z0 - 4, z1: lot.z1 + 1 };
  }

  return {
    opaque: new Float32Array(m.v),
    roof: new Float32Array(roof.v),
    glass: new Float32Array(glass.v),
    blobs: new Float32Array(blobs.v),
    lamps: lamps.slice(0, 8),
    inside: interior.map((r) => [r.x0 + h, r.z0 + h, r.x1 - h, r.z1 - h]),
    ao: (home.aoZones ?? interior).map((r) => [r.x0 + h, r.z0 + h, r.x1 - h, r.z1 - h]),
    shadowBox,
    fog: site.kind === 'city' ? 80 : site.kind === 'ph' ? 30 : 24,
  };
}
