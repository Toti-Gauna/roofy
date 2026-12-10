import type { Auction } from './listings';

/** The fictitious bidders' numbers (paddles), always the same, in the band, the auctions page and the room. */
export const PADDLES = [214, 37, 158, 92, 305, 61, 127, 248, 173, 19];

export interface SessionBid {
  /** Index into `PADDLES`; −1 is the visitor (only in the room). */
  who: number;
  amount: number;
  /** Epoch ms. */
  at: number;
}

export interface Session {
  phase: 'live' | 'closed';
  /** When this session opened and when it ends (later if a late bid added time). */
  start: number;
  endAt: number;
  /** When the next one opens. */
  nextAt: number;
  /** The bids placed up to `now`, oldest first. */
  bids: SessionBid[];
  /** Each bidder's ceiling in this session: the room keeps bidding with them when the visitor joins. */
  ceilings: number[];
}

/** A session every `seconds` + this long; the last bids stop this much before the next one opens. */
const BREAK_MS = 60_000;
const QUIET_MS = 15_000;

/** A small deterministic generator (mulberry32): every page computes the same session. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const cycleMs = (a: Auction) => a.seconds * 1000 + BREAK_MS;

/** The whole of session `k` of a listing's auction: every bid it will have and when it ends. */
function plan(id: string, a: Auction, k: number, start: number) {
  const r = random(hash(id) ^ Math.imul(k + 1, 2654435761));
  const between = (x: number, y: number) => x + r() * (y - x);
  const ceilings = Array.from({ length: a.bidders }, () => Math.round((a.base * between(a.ceiling[0], a.ceiling[1])) / a.increment) * a.increment);
  const hardEnd = start + cycleMs(a) - QUIET_MS;
  let endAt = start + a.seconds * 1000;
  const bids: SessionBid[] = [];
  let t = start + between(2000, 6000);
  while (t < endAt && t < hardEnd) {
    const top = bids[bids.length - 1];
    const need = top ? top.amount + a.increment : a.base;
    const able = ceilings.map((c, i) => ({ c, i })).filter(({ c, i }) => c >= need && top?.who !== i);
    if (!able.length) break;
    const { i, c } = able[Math.floor(r() * able.length)];
    const jump = r() < 0.18 && c >= need + a.increment ? a.increment : 0;
    bids.push({ who: i, amount: need + jump, at: Math.round(t) });
    // A bid in the last seconds puts the clock back (no sniping), never past the session's slot.
    if (endAt - t < a.extendWithin * 1000) endAt = Math.min(hardEnd, t + a.extendWithin * 1000);
    t += endAt - t < 40_000 ? between(2000, 6500) : between(4500, 12000);
  }
  return { bids, endAt: Math.round(endAt), ceilings };
}

/**
 * A listing's simulated auction at `now`: sessions one after the other, each the same on every page and every device
 * (seeded by the listing and the session's number), so the band, the auctions page and the room tell the same story.
 * Nothing is sent and nobody real bids: the pages label it a simulation.
 */
export function sessionAt(id: string, a: Auction, now: number): Session {
  const cycle = cycleMs(a);
  const offset = hash(id) % cycle;
  const k = Math.floor((now - offset) / cycle);
  const start = k * cycle + offset;
  const { bids, endAt, ceilings } = plan(id, a, k, start);
  return {
    phase: now < endAt ? 'live' : 'closed',
    start,
    endAt,
    nextAt: start + cycle,
    bids: bids.filter((b) => b.at <= now),
    ceilings,
  };
}
