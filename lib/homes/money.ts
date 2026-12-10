import type { Money } from './listings';

/**
 * Formats a price for `locale` (es-AR groups with dots: «USD 285.000», «$ 950.000»). On its own so the client pieces that
 * only show a price (the live lot, the auction room) do not pull every home's data into the page.
 */
export function formatMoney(m: Money, locale: string): string {
  const n = new Intl.NumberFormat(locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es-AR', { maximumFractionDigits: 0 }).format(m.amount);
  return m.currency === 'USD' ? `USD ${n}` : `$ ${n}`;
}
