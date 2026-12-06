import { describe, expect, it } from 'vitest';
import { HOMES } from '@/lib/homes';
import { clipWalk, coveredArea, itemRect, links, roomAt, roomById, route, walls, WALL_T } from '@/lib/homes/model';
import { buildScene } from '@/components/homes/scene';

const h = WALL_T / 2;

describe.each(Object.values(HOMES))('home $id', (home) => {
  it('has unique room ids and a viewpoint inside each room', () => {
    const ids = home.rooms.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of home.rooms) {
      const v = home.viewpoints.find((p) => p.room === r.id);
      expect(v, r.id).toBeDefined();
      expect(roomAt(home, v!.x, v!.z)?.id, r.id).toBe(r.id);
    }
    expect(ids).toContain(home.start);
  });

  it('reaches every room from the start, through doors', () => {
    for (const r of home.rooms) {
      if (r.id === home.start) continue;
      expect(route(home, home.start, r.id).length, r.id).toBeGreaterThan(0);
    }
    for (const l of links(home)) expect(l.a).not.toBe(l.b);
  });

  it('puts every opening on a wall line, or between two outdoor rooms', () => {
    const ws = walls(home);
    for (const o of home.openings) {
      const onWall = ws.some((w) => w.axis === o.axis && Math.abs(w.at - o.at) < 1e-6 && o.from >= w.from - 0.01 && o.to <= w.to + 0.01);
      const mid = (o.from + o.to) / 2;
      const [ax, az, bx, bz] = o.axis === 'x' ? [mid, o.at - 0.2, mid, o.at + 0.2] : [o.at - 0.2, mid, o.at + 0.2, mid];
      const outdoor = !roomAt(home, ax, az)?.interior && !roomAt(home, bx, bz)?.interior;
      expect(onWall || outdoor, JSON.stringify(o)).toBe(true);
      expect(o.to).toBeGreaterThan(o.from);
      expect(o.top).toBeLessThanOrEqual(home.wallH);
    }
  });

  it('keeps the furniture inside its room, clear of the walls', () => {
    for (const it of home.items) {
      if (it.type === 'pendant') continue;
      const r = itemRect(it);
      const room = roomAt(home, it.x, it.z)!;
      expect(room, `${it.type} at ${it.x},${it.z}`).toBeDefined();
      // Wall-mounted pieces may sit into the wall's face; outdoor rooms end at the party walls' faces.
      const inset = (room.interior ? h - 0.005 : -h - 0.01) - (it.type === 'art' ? 0.03 : 0);
      expect(r.x0, `${it.type} at ${it.x},${it.z}`).toBeGreaterThanOrEqual(room.x0 + inset);
      expect(r.x1, `${it.type} at ${it.x},${it.z}`).toBeLessThanOrEqual(room.x1 - inset);
      expect(r.z0, `${it.type} at ${it.x},${it.z}`).toBeGreaterThanOrEqual(room.z0 + inset);
      expect(r.z1, `${it.type} at ${it.x},${it.z}`).toBeLessThanOrEqual(room.z1 - inset);
    }
  });

  it('proposes a walkthrough that goes through no wall', () => {
    const { pts, cut } = clipWalk(home, home.walk);
    expect(cut).toBe(false);
    expect(pts).toHaveLength(home.walk.length);
    for (const [x, z] of home.walk) expect(roomAt(home, x, z), `${x},${z}`).toBeDefined();
  });

  it('cuts a drawn walk where it meets a wall', () => {
    const r = roomById(home, home.start);
    const inside: [number, number] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    // Straight out through the room's far side: some wall there is solid.
    const far: [number, number] = [inside[0], r.z1 + 30];
    expect(clipWalk(home, [inside, far]).cut).toBe(true);
  });

  it('has its info points in their rooms and a sensible covered area', () => {
    for (const p of home.infos) expect(roomById(home, p.room)).toBeDefined();
    expect(coveredArea(home)).toBeGreaterThan(40);
    expect(coveredArea(home)).toBeLessThan(200);
  });

  it('builds a scene', () => {
    const s = buildScene(home);
    expect(s.opaque.length).toBeGreaterThan(1000);
    expect(s.opaque.length % 10).toBe(0);
    expect(s.roof.length % 10).toBe(0);
    expect(s.lamps.length).toBeGreaterThan(0);
    expect(s.lamps.length).toBeLessThanOrEqual(8);
    expect(s.inside.length).toBeLessThanOrEqual(16);
    expect(s.ao.length).toBeLessThanOrEqual(16);
    for (const v of s.opaque) expect(Number.isFinite(v)).toBe(true);
  });
});
