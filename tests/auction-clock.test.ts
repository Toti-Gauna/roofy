import { describe, expect, it } from 'vitest';
import { cycleMs, sessionAt, PADDLES } from '@/lib/homes/auctionClock';
import { LISTINGS } from '@/lib/homes/listings';

const lots = LISTINGS.filter((l) => l.auction).map((l) => ({ id: l.id, a: l.auction! }));
const T0 = Date.UTC(2026, 11, 7, 15, 0, 0);

describe('the shared simulated auction (lib/homes/auctionClock.ts)', () => {
  it('there are auction lots to simulate', () => {
    expect(lots.length).toBeGreaterThan(0);
  });

  it('is the same on every call: same listing, same moment, same session', () => {
    for (const { id, a } of lots) {
      for (let k = 0; k < 20; k++) {
        const t = T0 + k * 37_123;
        expect(sessionAt(id, a, t)).toEqual(sessionAt(id, a, t));
      }
    }
  });

  it('follows the room’s rules: base first, at least the increment, never the same bidder twice in a row, within each ceiling', () => {
    for (const { id, a } of lots) {
      for (let k = 0; k < 40; k++) {
        const s = sessionAt(id, a, T0 + k * cycleMs(a) + cycleMs(a) - 1);
        if (!s.bids.length) continue;
        expect(s.bids[0].amount).toBeGreaterThanOrEqual(a.base);
        s.bids.forEach((b, i) => {
          expect(b.who).toBeGreaterThanOrEqual(0);
          expect(b.who).toBeLessThan(Math.min(a.bidders, PADDLES.length));
          expect(b.amount).toBeLessThanOrEqual(s.ceilings[b.who]);
          expect(b.at).toBeGreaterThanOrEqual(s.start);
          expect(b.at).toBeLessThanOrEqual(s.endAt);
          if (i) {
            const prev = s.bids[i - 1];
            expect(b.amount - prev.amount).toBeGreaterThanOrEqual(a.increment);
            expect(b.who).not.toBe(prev.who);
            expect(b.at).toBeGreaterThan(prev.at);
          }
        });
      }
    }
  });

  it('a bid in the last seconds puts the clock back, and a session never runs into the next one', () => {
    for (const { id, a } of lots) {
      for (let k = 0; k < 40; k++) {
        const s = sessionAt(id, a, T0 + k * cycleMs(a) + cycleMs(a) - 1);
        expect(s.endAt).toBeGreaterThanOrEqual(s.start + a.seconds * 1000);
        expect(s.endAt).toBeLessThan(s.nextAt);
        const last = s.bids[s.bids.length - 1];
        if (last && last.at > s.start + a.seconds * 1000 - a.extendWithin * 1000) expect(s.endAt - last.at).toBeLessThanOrEqual(a.extendWithin * 1000);
      }
    }
  });

  it('is live until it ends, then closed until the next one opens; bids only grow while it runs', () => {
    for (const { id, a } of lots) {
      const s = sessionAt(id, a, T0);
      let seen = 0;
      for (let t = s.start; t < s.nextAt; t += 1000) {
        const now = sessionAt(id, a, t);
        expect(now.start).toBe(s.start);
        expect(now.phase).toBe(t < s.endAt ? 'live' : 'closed');
        expect(now.bids.length).toBeGreaterThanOrEqual(seen);
        seen = now.bids.length;
      }
      expect(sessionAt(id, a, s.nextAt).start).toBe(s.nextAt);
    }
  });
});

describe('the live pieces stay light', () => {
  it('the live lot, the room and the clock never import the listings at runtime (they would bring every home)', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['components/portal/LiveAuction.tsx', 'components/portal/AuctionRoom.tsx', 'lib/homes/auctionClock.ts', 'lib/homes/money.ts']) {
      const src = readFileSync(f, 'utf8');
      const runtime = src.split('\n').filter((l) => /from '(@\/lib\/homes\/listings|\.\/listings)'/.test(l) && !/^import type /.test(l));
      expect(runtime, f).toEqual([]);
    }
  });
});
