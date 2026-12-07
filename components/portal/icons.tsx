import { I, type PortalIcon } from './glyphs';
import type { FactKey } from './data';

/** The icon of each fact of a listing's sheet. */
export const FACT_ICON: Record<FactKey, PortalIcon> = {
  covered: I.ruler,
  semi: I.gallery,
  lot: I.lot,
  total: I.expand,
  ambientes: I.door,
  dormitorios: I.bed,
  banos: I.bath,
  toilettes: I.toilet,
  cocheras: I.car,
  age: I.hourglass,
  orientation: I.compass,
};

/** The icon of each feature (`portal.features.<key>`). */
export const FEATURE_ICON: Record<string, PortalIcon> = {
  pileta: I.pool,
  deck: I.deck,
  cocinaIntegrada: I.kitchen,
  placard: I.wardrobe,
  luminoso: I.sun,
  jardin: I.tree,
  balcon: I.balcony,
  vistaRio: I.riverView,
  banera: I.bath,
  amenities: I.armchair,
  seguridad: I.shield,
  patio: I.fence,
  parrilla: I.flame,
  techosAltos: I.tall,
  pinotea: I.deck,
  sinExpensas: I.shield,
  reciclado: I.sun,
  galeria: I.gallery,
  suite: I.bed,
  cocinaIsla: I.kitchen,
};

/** What every listing brings: tour, model, plan, walk. */
export const EVERY_ICON = { tour: I.tour, model: I.model, plan: I.plan, walk: I.walk } as const;

/** The portal's mark: a roof line over a disc, the eclipse. */
export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <circle cx="16" cy="19" r="6.2" fill="#F7F4EE" />
      <circle cx="18.4" cy="17.6" r="5.2" fill="currentColor" />
      <path d="M6.5 14.2 16 6.8l9.5 7.4" fill="none" stroke="#F7F4EE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
