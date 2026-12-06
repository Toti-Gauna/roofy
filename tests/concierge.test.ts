import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { routing } from '@/i18n/routing';
import { MUSTS, fits, fold, isEmpty, readWish, type Words } from '@/lib/homes/concierge';
import { LISTINGS } from '@/lib/homes/listings';

type Finder = { words: Words; ex1: string; ex2: string; ex3: string; must: Record<string, string>; mustChip: Record<string, string> };
const finder = (locale: string) => (JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8')) as { portal: { finder: Finder } }).portal.finder;

/** The portal's guided search: fixed word lists, no model, so the same sentence always gets the same answer. */
describe('the guided search', () => {
  const es = finder('es').words;

  it('reads a sentence into a wish', () => {
    expect(readWish('Casa con pileta para comprar', es)).toEqual({ op: 'venta', type: 'casa', must: ['pileta'] });
    expect(readWish('Alquiler con balcón, 3 ambientes', es)).toEqual({ op: 'alquiler', must: ['balcon'], rooms: 3 });
    expect(readWish('un PH con patio y parrilla, tres ambientes', es)).toEqual({ type: 'ph', must: ['patio', 'parrilla'], rooms: 3 });
    expect(readWish('quiero ofertar en un remate', es).op).toBe('subasta');
  });

  it('matches whole words only and says when it understood nothing', () => {
    // «casamiento» is not «casa», «pilates» is not «pileta».
    expect(isEmpty(readWish('casamiento y pilates', es))).toBe(true);
    expect(isEmpty(readWish('hola', es))).toBe(true);
    expect(fold('Jardín Baño')).toBe('jardin bano');
  });

  it('lists full fits first, then the closest with what they lack', () => {
    const pool = fits(LISTINGS, { op: 'venta', type: 'casa', must: ['pileta'] });
    expect(pool[0].listing.id).toBe('aurora');
    expect(pool[0].missing).toEqual([]);
    const none = fits(LISTINGS, { op: 'alquiler', must: ['pileta'] });
    expect(none.every((f) => f.missing.length > 0)).toBe(true);
    expect(none[0].missing).toHaveLength(1);
    // A garage counts as a must-have when the listing has a space.
    expect(fits(LISTINGS, { must: ['cochera'] }).filter((f) => !f.missing.length).map((f) => f.listing.id)).not.toContain('limonero');
  });

  it.each(routing.locales)('understands its own examples in %s, and each finds a home', (locale) => {
    const f = finder(locale);
    for (const ex of [f.ex1, f.ex2, f.ex3]) {
      const w = readWish(ex, f.words);
      expect(isEmpty(w), ex).toBe(false);
      expect(fits(LISTINGS, w)[0].missing, ex).toEqual([]);
    }
    for (const m of MUSTS) {
      expect(f.must[m], m).toBeTruthy();
      expect(f.mustChip[m], m).toBeTruthy();
      expect(readWish(f.words.must[m].split(',')[0], f.words).must, `${locale} ${m}`).toContain(m);
    }
  });
});
