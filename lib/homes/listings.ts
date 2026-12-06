import { HOMES } from '.';
import { coveredArea, semiCoveredArea, type Home } from './model';

/**
 * The demo portal's listings (`/<locale>/propiedades/`): four fictitious homes published by a fictitious agency, all of
 * them labelled «Demo». Numbers here are the listings' data (prices of fictitious homes, not Eclipse's offers); names,
 * neighborhoods and texts live in `messages/*.json` (`portal.listings.<id>.*`).
 */

export type Operation = 'venta' | 'alquiler' | 'subasta';
export type PropertyType = 'casa' | 'departamento' | 'ph';
export type Currency = 'USD' | 'ARS';

export interface Money {
  currency: Currency;
  amount: number;
}

export interface Auction {
  currency: Currency;
  /** The opening bid. */
  base: number;
  /** Each bid adds at least this much. */
  increment: number;
  /** Below this, the auction ends without a sale (shown only as reached / not reached). */
  reserve: number;
  /** How long the simulated room lasts, in seconds, before the last-minute extensions. */
  seconds: number;
  /** A bid in the last `extendWithin` seconds puts the clock back to it. */
  extendWithin: number;
  /** How many fictitious bidders take part, and how far each may go (as a multiple of the base). */
  bidders: number;
  ceiling: [number, number];
}

export interface Listing {
  id: string;
  home: Home;
  op: Operation;
  type: PropertyType;
  /** Sale or rent price (rent: per month); for an auction, the opening bid. */
  price: Money;
  expensas?: Money;
  auction?: Auction;
  /** m²: covered (from the plan), semi-covered (galleries, balconies) and the lot (or the total, for an apartment). */
  covered: number;
  semi: number;
  lot: number;
  ambientes: number;
  dormitorios: number;
  banos: number;
  toilettes: number;
  cocheras: number;
  /** Years; 0 is brand new. */
  age: number;
  orientation: 'N' | 'S' | 'E' | 'O' | 'NE' | 'NO' | 'SE' | 'SO';
  /** Feature keys (`portal.features.<key>`). */
  features: string[];
  /** Where it sits on the portal's illustrated map of a fictitious city (viewBox 1000 × 640). */
  map: [number, number];
  /** The photos (rendered from the 3D model): `public/propiedades/<id>/<shot>.webp`. The first is the cover. */
  shots: string[];
}

const area = (home: Home) => Math.round(coveredArea(home));
const semi = (home: Home) => Math.round(semiCoveredArea(home));

export const LISTINGS: Listing[] = [
  {
    id: 'aurora',
    home: HOMES.aurora,
    op: 'venta',
    type: 'casa',
    price: { currency: 'USD', amount: 285000 },
    covered: area(HOMES.aurora),
    semi: 0,
    lot: 450,
    ambientes: 3,
    dormitorios: 1,
    banos: 1,
    toilettes: 0,
    cocheras: 1,
    age: 4,
    orientation: 'N',
    features: ['pileta', 'deck', 'cocinaIntegrada', 'placard', 'luminoso', 'jardin'],
    map: [380, 500],
    shots: ['exterior', 'living', 'cocina', 'dormitorio', 'maqueta'],
  },
  {
    id: 'mirador',
    home: HOMES.mirador,
    op: 'alquiler',
    type: 'departamento',
    price: { currency: 'ARS', amount: 950000 },
    expensas: { currency: 'ARS', amount: 145000 },
    covered: area(HOMES.mirador),
    semi: semi(HOMES.mirador),
    lot: area(HOMES.mirador) + semi(HOMES.mirador),
    ambientes: 3,
    dormitorios: 2,
    banos: 1,
    toilettes: 0,
    cocheras: 1,
    age: 0,
    orientation: 'N',
    features: ['balcon', 'vistaRio', 'cocinaIntegrada', 'banera', 'amenities', 'seguridad'],
    map: [700, 168],
    shots: ['balcon', 'living', 'cocina', 'dormitorio', 'maqueta'],
  },
  {
    id: 'limonero',
    home: HOMES.limonero,
    op: 'subasta',
    type: 'ph',
    price: { currency: 'USD', amount: 135000 },
    auction: { currency: 'USD', base: 135000, increment: 2000, reserve: 149000, seconds: 180, extendWithin: 30, bidders: 6, ceiling: [1.05, 1.32] },
    covered: area(HOMES.limonero),
    semi: 0,
    lot: 119,
    ambientes: 3,
    dormitorios: 2,
    banos: 1,
    toilettes: 0,
    cocheras: 0,
    age: 70,
    orientation: 'N',
    features: ['patio', 'parrilla', 'techosAltos', 'pinotea', 'sinExpensas', 'reciclado'],
    map: [540, 336],
    shots: ['patio', 'living', 'cocina', 'dormitorio', 'maqueta'],
  },
  {
    id: 'alamos',
    home: HOMES.alamos,
    op: 'subasta',
    type: 'casa',
    price: { currency: 'USD', amount: 310000 },
    auction: { currency: 'USD', base: 310000, increment: 5000, reserve: 340000, seconds: 180, extendWithin: 30, bidders: 8, ceiling: [1.04, 1.3] },
    covered: area(HOMES.alamos),
    semi: semi(HOMES.alamos),
    lot: 690,
    ambientes: 5,
    dormitorios: 3,
    banos: 1,
    toilettes: 1,
    cocheras: 2,
    age: 12,
    orientation: 'N',
    features: ['pileta', 'galeria', 'parrilla', 'suite', 'jardin', 'cocinaIsla'],
    map: [300, 214],
    shots: ['exterior', 'living', 'galeria', 'cocina', 'maqueta'],
  },
];

export const listingById = (id: string): Listing => {
  const l = LISTINGS.find((x) => x.id === id);
  if (!l) throw new Error(`No listing ${id}`);
  return l;
};

/** Formats a price for `locale` (es-AR groups with dots: «USD 285.000», «$ 950.000»). */
export function formatMoney(m: Money, locale: string): string {
  const n = new Intl.NumberFormat(locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es-AR', { maximumFractionDigits: 0 }).format(m.amount);
  return m.currency === 'USD' ? `USD ${n}` : `$ ${n}`;
}
