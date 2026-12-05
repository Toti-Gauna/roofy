import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { routing } from '@/i18n/routing';
import { INFO_IDS, INFO_POINTS, LINKS, OPENINGS, ROOM_IDS, VIEWPOINTS, roomById, route, viewpoint } from '@/lib/tour360/house';

type Tree = { [key: string]: Tree | string };
const load = (locale: string): Tree => JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8')) as Tree;
const inRoom = (id: (typeof ROOM_IDS)[number], x: number, z: number) => {
  const r = roomById(id);
  return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
};

describe('Casa Aurora (the 360 tour demo)', () => {
  it('has one viewpoint per room, inside it', () => {
    expect(VIEWPOINTS.map((v) => v.room).sort()).toEqual([...ROOM_IDS].sort());
    for (const v of VIEWPOINTS) expect(inRoom(v.room, v.x, v.z), v.room).toBe(true);
  });

  it('puts every door hotspot in an opening a person can walk through', () => {
    for (const l of LINKS) {
      const hole = OPENINGS.find(
        (o) => o.kind !== 'window' && o.bottom === 0 && (o.axis === 'x' ? o.at === l.z && l.x > o.from && l.x < o.to : o.at === l.x && l.z > o.from && l.z < o.to),
      );
      expect(hole, `${l.a} ↔ ${l.b}`).toBeDefined();
      expect(hole!.top).toBeGreaterThan(2);
    }
  });

  it('walks from any room to any other, through doors only', () => {
    for (const a of ROOM_IDS) {
      for (const b of ROOM_IDS) {
        const steps = route(a, b);
        if (a === b) expect(steps).toEqual([]);
        else {
          expect(steps.length, `${a} → ${b}`).toBeGreaterThan(0);
          expect(steps.at(-1)!.room).toBe(b);
        }
      }
    }
    expect(route('bano', 'patio').map((s) => s.room)).toEqual(['dormitorio', 'living', 'patio']);
  });

  it('keeps each detail point in its room', () => {
    expect(INFO_POINTS.map((p) => p.id).sort()).toEqual([...INFO_IDS].sort());
    for (const p of INFO_POINTS) {
      const r = roomById(p.room);
      expect(p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 - 0.1 && p.z <= r.z1 + 0.1, p.id).toBe(true);
    }
    expect(viewpoint('patio').yaw).toBe(180);
  });

  it.each(routing.locales)('names every room and detail in %s, with the «Demo» label and no price', (locale) => {
    const t = load(locale).tour360 as Tree;
    for (const id of ROOM_IDS) expect((t.rooms as Tree)[id]).toBeTruthy();
    for (const id of INFO_IDS) expect(((t.info as Tree)[id] as Tree).title).toBeTruthy();
    expect(t.demoBadge).toBe('Demo');
    const all = JSON.stringify(t);
    expect(all).not.toMatch(/USD|US\$|\$\s?\d|R\$|ARS|\/mes|\/month|\/mês/);
    expect(all).not.toMatch(/\b(IA|AI)\b/);
  });
});
