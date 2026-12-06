import type { Listing, Operation, PropertyType } from './listings';

/**
 * The portal's guided search («Contanos qué buscás»): what the visitor asks for, read from the buttons or from a sentence,
 * and the listings that fit it. Fixed rules, no model: words are looked up in lists that come from `messages/*.json`
 * (`portal.finder.words.*`), so the same sentence always gets the same answer.
 */

export const MUSTS = ['pileta', 'balcon', 'patio', 'parrilla', 'jardin', 'cochera'] as const;
export type Must = (typeof MUSTS)[number];

export interface Wish {
  op?: Operation;
  type?: PropertyType;
  /** At least this many rooms («ambientes»). */
  rooms?: number;
  must: Must[];
}

export const emptyWish = (): Wish => ({ must: [] });

/** Whether a listing has a must-have: a feature, or a garage space. */
export function has(l: Listing, m: Must): boolean {
  return m === 'cochera' ? l.cocheras > 0 : l.features.includes(m);
}

export interface Fit {
  listing: Listing;
  /** What the wish asked for and the listing has. */
  ok: string[];
  /** What it asked for and the listing lacks («op», «type», «rooms» or a must-have). */
  missing: string[];
}

/** How each listing fits the wish: the full fits first, then the closest ones (fewest misses, then most rooms). */
export function fits(listings: readonly Listing[], w: Wish): Fit[] {
  return listings
    .map((l) => {
      const ok: string[] = [];
      const missing: string[] = [];
      const check = (asked: boolean, met: boolean, key: string) => {
        if (asked) (met ? ok : missing).push(key);
      };
      check(!!w.op, l.op === w.op, 'op');
      check(!!w.type, l.type === w.type, 'type');
      check(!!w.rooms, l.ambientes >= (w.rooms ?? 0), 'rooms');
      for (const m of w.must) check(true, has(l, m), m);
      return { listing: l, ok, missing };
    })
    .sort((a, b) => a.missing.length - b.missing.length || b.ok.length - a.ok.length || b.listing.ambientes - a.listing.ambientes);
}

/** Lists of words per idea, from `portal.finder.words.*` (comma-separated, lower case, without accents). */
export interface Words {
  op: Record<Operation, string>;
  type: Record<PropertyType, string>;
  must: Record<Must, string>;
  /** Words that follow a number of rooms: «3 ambientes», «3 rooms». */
  rooms: string;
  /** Number words, «uno» to «seis», in order. */
  numbers: string;
}

/** Lower case, no accents: «Baño» → «bano». */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const list = (s: string) =>
  s
    .split(',')
    .map((w) => fold(w.trim()))
    .filter(Boolean);

/** Whether `text` (folded) has one of `words` as a whole word or phrase. */
function mentions(text: string, words: string): boolean {
  return list(words).some((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(text));
}

/**
 * Reads a sentence («casa con pileta para comprar, 3 ambientes»). Returns only what it recognized; an empty wish means
 * nothing was understood. The first operation and type named win.
 */
export function readWish(sentence: string, words: Words): Wish {
  const text = fold(sentence);
  const w: Wish = { must: [] };
  for (const op of Object.keys(words.op) as Operation[]) if (!w.op && mentions(text, words.op[op])) w.op = op;
  for (const t of Object.keys(words.type) as PropertyType[]) if (!w.type && mentions(text, words.type[t])) w.type = t;
  for (const m of MUSTS) if (mentions(text, words.must[m])) w.must.push(m);
  const units = list(words.rooms).join('|');
  const nums = list(words.numbers);
  const n = text.match(new RegExp(`(\\d|${nums.join('|')})\\s*(?:${units})`));
  if (n) {
    const v = /\d/.test(n[1]) ? Number(n[1]) : nums.indexOf(n[1]) + 1;
    if (v >= 1 && v <= 9) w.rooms = v;
  }
  return w;
}

export const isEmpty = (w: Wish) => !w.op && !w.type && !w.rooms && w.must.length === 0;
