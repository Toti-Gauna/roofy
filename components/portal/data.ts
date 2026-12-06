import { BASE_PATH } from '@/lib/env';
import { formatMoney, type Listing } from '@/lib/homes/listings';
import type { CardData } from './Browser';

/** A `getTranslations` function for the `portal` namespace, narrowed to what these helpers use. */
type T = (key: string, values?: Record<string, string | number>) => string;

export const photoUrl = (id: string, shot: string) => `${BASE_PATH}/propiedades/${id}/${shot}.webp`;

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

/** The listing's sheet, in order: areas, rooms, age, orientation. `short` keeps the card's four. */
export function facts(t: T, l: Listing, short = false): string[] {
  const out = [t('facts.covered', { n: l.covered })];
  if (short) return [...out, t('facts.ambientes', { n: l.ambientes }), t('facts.dormitorios', { n: l.dormitorios }), t('facts.banos', { n: l.banos })];
  if (l.semi) out.push(t('facts.semi', { n: l.semi }));
  out.push(l.type === 'departamento' ? t('facts.total', { n: l.lot }) : t('facts.lot', { n: l.lot }));
  out.push(t('facts.ambientes', { n: l.ambientes }), t('facts.dormitorios', { n: l.dormitorios }), t('facts.banos', { n: l.banos }));
  if (l.toilettes) out.push(t('facts.toilettes', { n: l.toilettes }));
  if (l.cocheras) out.push(t('facts.cocheras', { n: l.cocheras }));
  out.push(l.age === 0 ? t('facts.new') : t('facts.age', { n: l.age }));
  out.push(t('facts.orientation', { o: t(`orientation.${l.orientation}`) }));
  return out;
}

export function cardData(t: T, l: Listing, locale: string, href: string): CardData {
  const name = t(`listings.${l.id}.name`);
  const { price, note } = priceTexts(t, l, locale);
  return {
    id: l.id,
    href,
    name,
    barrio: t(`listings.${l.id}.barrio`),
    title: t(`listings.${l.id}.title`),
    op: l.op,
    type: l.type,
    opLabel: t(`op.${l.op}`),
    typeLabel: t(`type.${l.type}`),
    price,
    priceNote: note,
    facts: facts(t, l, true),
    photo: photoUrl(l.id, l.shots[0]),
    photoAlt: t('card.photoAlt', { name }),
    planAlt: t('card.planAlt', { name }),
    ambientes: l.ambientes,
    covered: l.covered,
    live: !!l.auction,
  };
}
