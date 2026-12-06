import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { routing } from '@/i18n/routing';
import { aurora } from '@/lib/homes/houses/aurora';
import { links, roomById, route, viewpoint } from '@/lib/homes/model';

type Tree = { [key: string]: Tree | string };
const load = (locale: string): Tree => JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8')) as Tree;
const ROOM_IDS = aurora.rooms.map((r) => r.id);

/** Casa Aurora on the 360 tour page (`/<locale>/tour-360/`). The checks every home shares are in tests/homes.test.ts. */
describe('Casa Aurora (the 360 tour demo)', () => {
  it('puts every door hotspot in an opening a person can walk through', () => {
    for (const l of links(aurora)) {
      const hole = aurora.openings.find(
        (o) => o.kind !== 'window' && o.bottom === 0 && (o.axis === 'x' ? o.at === l.z && l.x > o.from && l.x < o.to : o.at === l.x && l.z > o.from && l.z < o.to),
      );
      expect(hole, `${l.a} ↔ ${l.b}`).toBeDefined();
      expect(hole!.top).toBeGreaterThan(2);
    }
  });

  it('walks from any room to any other, through doors only', () => {
    for (const a of ROOM_IDS) {
      for (const b of ROOM_IDS) {
        const steps = route(aurora, a, b);
        if (a === b) expect(steps).toEqual([]);
        else expect(steps.at(-1)?.room, `${a} → ${b}`).toBe(b);
      }
    }
    expect(route(aurora, 'bano', 'patio').map((s) => s.room)).toEqual(['dormitorio', 'living', 'patio']);
  });

  it('keeps each detail point in its room', () => {
    for (const p of aurora.infos) {
      const r = roomById(aurora, p.room);
      expect(p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 - 0.1 && p.z <= r.z1 + 0.1, p.id).toBe(true);
    }
    expect(viewpoint(aurora, 'patio').yaw).toBe(180);
  });

  it.each(routing.locales)('names every room and detail in %s, with the «Demo» label and no price', (locale) => {
    const m = load(locale);
    const t = m.tour360 as Tree;
    for (const id of ROOM_IDS) expect((t.rooms as Tree)[id]).toBeTruthy();
    const info = ((m.homes as Tree).info as Tree).aurora as Tree;
    for (const p of aurora.infos) expect((info[p.id] as Tree).title).toBeTruthy();
    expect(t.demoBadge).toBe('Demo');
    const all = JSON.stringify(t);
    expect(all).not.toMatch(/USD|US\$|\$\s?\d|R\$|ARS|\/mes|\/month|\/mês/);
    expect(all).not.toMatch(/\b(IA|AI)\b/);
  });
});
