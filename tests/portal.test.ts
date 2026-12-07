import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { routing } from '@/i18n/routing';
import { HOMES } from '@/lib/homes';
import { LISTINGS, formatMoney } from '@/lib/homes/listings';
import { coveredArea } from '@/lib/homes/model';

type Tree = { [key: string]: Tree | string };
const load = (locale: string): Tree => JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), 'utf8')) as Tree;
const at = (t: Tree, path: string) => path.split('.').reduce<Tree | string | undefined>((n, k) => (n && typeof n === 'object' ? n[k] : undefined), t);

/** The demo property portal (`/<locale>/propiedades/`): four fictitious listings, two of them up for (simulated) auction. */
describe('the demo portal', () => {
  it('has one listing per home, with unique ids and its pictures on disk', () => {
    expect(LISTINGS.map((l) => l.id).sort()).toEqual(Object.keys(HOMES).sort());
    for (const l of LISTINGS) {
      expect(l.home.id).toBe(l.id);
      expect(l.shots.length, l.id).toBeGreaterThanOrEqual(3);
      expect(l.shots).toContain('maqueta');
      for (const s of l.shots) expect(existsSync(new URL(`../public/propiedades/${l.id}/${s}.webp`, import.meta.url)), `${l.id}/${s}`).toBe(true);
    }
    expect(existsSync(new URL('../public/tour-360/poster.webp', import.meta.url))).toBe(true);
    expect(existsSync(new URL('../public/propiedades/hero.webp', import.meta.url))).toBe(true);
  });

  it('gives every picture its smaller copies and a blurred placeholder (scripts/homes-stills.mjs)', () => {
    const stills = JSON.parse(readFileSync(new URL('../lib/homes/stills.json', import.meta.url), 'utf8')) as Record<string, string>;
    const file = (name: string) => existsSync(new URL(`../public/${name}.webp`, import.meta.url));
    for (const l of LISTINGS) {
      for (const s of l.shots) {
        const name = `propiedades/${l.id}/${s}`;
        expect(file(`${name}-640`), name).toBe(true);
        expect(stills[name], name).toMatch(/^data:image\/webp;base64,/);
        expect(stills[name].length, name).toBeLessThan(1200);
      }
    }
    for (const w of [800, 1400]) expect(file(`propiedades/hero-${w}`), `hero-${w}`).toBe(true);
    expect(stills['propiedades/hero']).toMatch(/^data:image\/webp;base64,/);
  });

  it('has a turning model for every card and draws its icons itself', () => {
    for (const l of LISTINGS) expect(existsSync(new URL(`../public/propiedades/${l.id}/spin.webp`, import.meta.url)), l.id).toBe(true);
    // The portal's own icons (components/portal/glyphs.tsx): no icon library in its pages and components.
    const files = [
      ...readdirSync(new URL('../components/portal/', import.meta.url)).map((f) => `../components/portal/${f}`),
      '../app/[locale]/propiedades/page.tsx',
      '../app/[locale]/propiedades/[id]/page.tsx',
      '../app/[locale]/propiedades/subastas/page.tsx',
    ].filter((f) => /\.tsx?$/.test(f));
    for (const f of files) expect(readFileSync(new URL(f, import.meta.url), 'utf8'), f).not.toMatch(/from 'lucide-react'/);
  });

  it('can count each price up to exactly what it says', () => {
    // components/portal/data.ts splits «Base USD 135.000» around the bare number for `Tally`.
    for (const locale of routing.locales) {
      for (const l of LISTINGS) {
        const price = formatMoney(l.price, locale);
        const bare = formatMoney({ ...l.price, currency: 'ARS' }, locale).slice(2);
        expect(price.endsWith(bare), `${locale} ${l.id}`).toBe(true);
      }
    }
  });

  it('puts every listing on the map, apart from the others', () => {
    for (const l of LISTINGS) {
      // Inside the drawing (1000 × 640), away from the edges a cropped map can lose.
      expect(l.map[0], l.id).toBeGreaterThanOrEqual(200);
      expect(l.map[0], l.id).toBeLessThanOrEqual(800);
      expect(l.map[1], l.id).toBeGreaterThanOrEqual(120);
      expect(l.map[1], l.id).toBeLessThanOrEqual(560);
    }
    for (const a of LISTINGS)
      for (const b of LISTINGS) if (a !== b) expect(Math.hypot(a.map[0] - b.map[0], a.map[1] - b.map[1]), `${a.id}/${b.id}`).toBeGreaterThan(120);
  });

  it('states areas the plan backs up', () => {
    for (const l of LISTINGS) {
      // The sheet's covered area is the model's, within 10 % (walls and rounding).
      expect(Math.abs(l.covered - coveredArea(l.home)) / l.covered, l.id).toBeLessThan(0.1);
      expect(l.dormitorios).toBe(l.home.rooms.filter((r) => r.kind === 'dormitorio').length);
      expect(l.banos).toBe(l.home.rooms.filter((r) => r.kind === 'bano').length);
    }
  });

  it('runs auctions that can end with and without a sale', () => {
    const auctions = LISTINGS.filter((l) => l.auction);
    expect(auctions.length).toBeGreaterThanOrEqual(1);
    for (const l of auctions) {
      const a = l.auction!;
      expect(l.op).toBe('subasta');
      expect(l.price.amount).toBe(a.base);
      expect(a.reserve).toBeGreaterThan(a.base);
      expect(a.increment).toBeGreaterThan(0);
      expect((a.reserve - a.base) % a.increment, l.id).toBe(0);
      expect(a.extendWithin).toBeLessThan(a.seconds);
      // Some bidders may stop under the reserve, some go past it.
      expect(a.base * a.ceiling[0]).toBeLessThan(a.reserve);
      expect(a.base * a.ceiling[1]).toBeGreaterThan(a.reserve);
    }
    for (const l of LISTINGS.filter((x) => !x.auction)) expect(l.op).not.toBe('subasta');
  });

  it('formats money the way each language reads it', () => {
    expect(formatMoney({ currency: 'USD', amount: 285000 }, 'es')).toBe('USD 285.000');
    expect(formatMoney({ currency: 'ARS', amount: 950000 }, 'es')).toBe('$ 950.000');
    expect(formatMoney({ currency: 'USD', amount: 285000 }, 'en')).toMatch(/285,000/);
  });

  it.each(routing.locales)('has every listing, feature and shot in %s, labelled «Demo», with no «IA»', (locale) => {
    const m = load(locale);
    const p = m.portal as Tree;
    expect(p.demoBadge).toBe('Demo');
    for (const l of LISTINGS) {
      for (const k of ['name', 'barrio', 'title', 'description']) expect(at(p, `listings.${l.id}.${k}`), `${l.id}.${k}`).toBeTruthy();
      for (const f of l.features) expect(at(p, `features.${f}`), f).toBeTruthy();
      for (const s of l.shots) expect(at(p, `listing.shots.${s}`), s).toBeTruthy();
      expect(at(p, `orientation.${l.orientation}`)).toBeTruthy();
      for (const r of l.home.rooms) expect(at(m.homes as Tree, `kinds.${r.kind}`), r.kind).toBeTruthy();
      for (const i of l.home.infos) expect(at(m.homes as Tree, `info.${l.id}.${i.id}.title`), `${l.id}.${i.id}`).toBeTruthy();
    }
    for (const k of ['hero.title', 'hero.search', 'results.title', 'finder.title', 'band.title', 'every.title', 'footer.legal'])
      expect(at(p, k), k).toBeTruthy();
    const all = JSON.stringify([p, m.homes, m.portalMeta, m.auctionsMeta]);
    expect(all).not.toMatch(/\b(IA|AI)\b/);
    // The auction says it is a simulation and that nothing is sent.
    expect(at(p, 'auction.simNote')).toBeTruthy();
    expect(at(p, 'listing.contactNote')).toBeTruthy();
  });
});
