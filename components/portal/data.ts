import { BASE_PATH } from '@/lib/env';
import { formatMoney, type Listing } from '@/lib/homes/listings';
import stills from '@/lib/homes/stills.json';

/** A `getTranslations` function for the `portal` namespace, narrowed to what these helpers use. */
type T = (key: string, values?: Record<string, string | number>) => string;

export const photoUrl = (id: string, shot: string) => `${BASE_PATH}/propiedades/${id}/${shot}.webp`;

/** A rendered picture with its smaller copies and its blurred placeholder (see `Still`). */
export interface StillSet {
  src: string;
  srcSet: string;
  placeholder?: string;
  width: number;
  height: number;
}

const PLACEHOLDERS: Record<string, string> = stills;

/** `still('aurora/exterior')` for a listing's shot, `still('hero')` for the portal's hero. */
export function still(name: string): StillSet {
  const base = `${BASE_PATH}/propiedades/${name}`;
  const [width, height, smaller] = name === 'hero' ? [2400, 1200, [800, 1400]] : [1280, 800, [640]];
  return {
    src: `${base}.webp`,
    srcSet: [...smaller.map((w) => `${base}-${w}.webp ${w}w`), `${base}.webp ${width}w`].join(', '),
    placeholder: PLACEHOLDERS[`propiedades/${name}`],
    width,
    height,
  };
}

/** The price line and what goes under it (per month and fees, or the opening bid). */
export function priceTexts(t: T, l: Listing, locale: string): { price: string; note?: string } {
  const price = formatMoney(l.price, locale);
  if (l.op === 'alquiler') {
    const fees = l.expensas ? ` ${t('card.expensas', { amount: formatMoney(l.expensas, locale) })}` : '';
    return { price, note: `${t('card.perMonth')}${fees}` };
  }
  if (l.op === 'subasta') return { price: t('card.base', { amount: price }) };
  return { price };
}

export type FactKey = 'covered' | 'semi' | 'lot' | 'total' | 'ambientes' | 'dormitorios' | 'banos' | 'toilettes' | 'cocheras' | 'age' | 'orientation';

/** The listing's sheet, in order: areas, rooms, age, orientation. `short` keeps the card's four. */
export function factList(t: T, l: Listing, short = false): { key: FactKey; text: string }[] {
  const out: { key: FactKey; text: string }[] = [{ key: 'covered', text: t('facts.covered', { n: l.covered }) }];
  const rooms = [
    { key: 'ambientes' as const, text: t('facts.ambientes', { n: l.ambientes }) },
    { key: 'dormitorios' as const, text: t('facts.dormitorios', { n: l.dormitorios }) },
    { key: 'banos' as const, text: t('facts.banos', { n: l.banos }) },
  ];
  if (short) return [...out, ...rooms];
  if (l.semi) out.push({ key: 'semi', text: t('facts.semi', { n: l.semi }) });
  out.push(l.type === 'departamento' ? { key: 'total', text: t('facts.total', { n: l.lot }) } : { key: 'lot', text: t('facts.lot', { n: l.lot }) });
  out.push(...rooms);
  if (l.toilettes) out.push({ key: 'toilettes', text: t('facts.toilettes', { n: l.toilettes }) });
  if (l.cocheras) out.push({ key: 'cocheras', text: t('facts.cocheras', { n: l.cocheras }) });
  out.push({ key: 'age', text: l.age === 0 ? t('facts.new') : t('facts.age', { n: l.age }) });
  out.push({ key: 'orientation', text: t('facts.orientation', { o: t(`orientation.${l.orientation}`) }) });
  return out;
}

/** What a listing card shows (`ListingCard`), in the page's language. */
export interface CardData {
  id: string;
  href: string;
  name: string;
  place: string;
  barrio: string;
  title: string;
  op: Listing['op'];
  type: Listing['type'];
  opLabel: string;
  price: string;
  priceNote?: string;
  facts: { key: FactKey; text: string }[];
  photo: StillSet;
  /** The card's carousel: up to three pictures (the cut-away model turns in its own frame, `spin`). */
  slides: { set: StillSet; shot: string }[];
  /** 12 frames side by side (scripts/homes-stills.mjs). */
  spin: string;
  /** The price as a number and the words around it, so it can count up (`Tally`). */
  priceValue: number;
  priceAround: [string, string];
  locale: string;
  photoAlt: string;
  planAlt: string;
  ambientes: number;
  covered: number;
  features: string[];
  cocheras: number;
  map: [number, number];
}

/** «Base USD 135.000» around «135.000» → ['Base USD ', '']. */
function around(text: string, number: string): [string, string] {
  const at = text.indexOf(number);
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + number.length)];
}

export function cardData(t: T, l: Listing, locale: string, href: string): CardData {
  const name = t(`listings.${l.id}.name`);
  const barrio = t(`listings.${l.id}.barrio`);
  const { price, note } = priceTexts(t, l, locale);
  return {
    id: l.id,
    href,
    name,
    barrio,
    place: t('place', { barrio, city: t('city') }),
    title: t(`listings.${l.id}.title`),
    op: l.op,
    type: l.type,
    opLabel: l.auction ? t('card.live') : t(`op.${l.op}`),
    price,
    priceNote: note,
    facts: factList(t, l, true),
    photo: still(`${l.id}/${l.shots[0]}`),
    slides: l.shots
      .filter((s) => s !== 'maqueta')
      .slice(0, 3)
      .map((s) => ({ set: still(`${l.id}/${s}`), shot: s })),
    spin: `${BASE_PATH}/propiedades/${l.id}/spin.webp`,
    priceValue: l.price.amount,
    priceAround: around(price, formatMoney({ ...l.price, currency: 'ARS' }, locale).slice(2)),
    locale,
    photoAlt: t('card.photoAlt', { name }),
    planAlt: t('card.planAlt', { name }),
    ambientes: l.ambientes,
    covered: l.covered,
    features: l.features,
    cocheras: l.cocheras,
    map: l.map,
  };
}

/** The card's own labels. */
export interface CardText {
  photo: string;
  plan: string;
  tour3d: string;
  demo: string;
  /** The ones below carry `{name}` (and `{n}`, `{total}`), filled in the card. */
  open: string;
  save: string;
  savedNow: string;
  removedNow: string;
  slides: string;
  prev: string;
  next: string;
  slide: string;
  spin: string;
}

export function cardText(t: T): CardText {
  const name = { name: '{name}' };
  return {
    photo: t('card.photo'),
    plan: t('card.plan'),
    tour3d: t('card.tour3d'),
    demo: t('demoBadge'),
    open: t('card.open', name),
    save: t('card.save', name),
    savedNow: t('card.savedNow', name),
    removedNow: t('card.removedNow', name),
    slides: t('card.slides', name),
    prev: t('card.prev'),
    next: t('card.next'),
    slide: t('card.slide', { n: '{n}', total: '{total}' }),
    spin: t('card.spin', name),
  };
}
