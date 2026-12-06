import {
  Armchair,
  Bath,
  BedDouble,
  Box,
  Building2,
  Car,
  ChefHat,
  Compass,
  DoorOpen,
  Fence,
  Flame,
  Hourglass,
  LandPlot,
  Layers,
  type LucideIcon,
  Maximize2,
  Mountain,
  Route,
  Ruler,
  ShieldCheck,
  SquareDashed,
  Sun,
  Toilet,
  Trees,
  Umbrella,
  View,
  Waves,
} from 'lucide-react';
import type { FactKey } from './data';

/** The icon of each fact of a listing's sheet. */
export const FACT_ICON: Record<FactKey, LucideIcon> = {
  covered: Ruler,
  semi: Umbrella,
  lot: LandPlot,
  total: Maximize2,
  ambientes: DoorOpen,
  dormitorios: BedDouble,
  banos: Bath,
  toilettes: Toilet,
  cocheras: Car,
  age: Hourglass,
  orientation: Compass,
};

/** The icon of each feature (`portal.features.<key>`). */
export const FEATURE_ICON: Record<string, LucideIcon> = {
  pileta: Waves,
  deck: Layers,
  cocinaIntegrada: ChefHat,
  placard: SquareDashed,
  luminoso: Sun,
  jardin: Trees,
  balcon: Building2,
  vistaRio: Mountain,
  banera: Bath,
  amenities: Armchair,
  seguridad: ShieldCheck,
  patio: Fence,
  parrilla: Flame,
  techosAltos: Maximize2,
  pinotea: Layers,
  sinExpensas: ShieldCheck,
  reciclado: Sun,
  galeria: Umbrella,
  suite: BedDouble,
  cocinaIsla: ChefHat,
};

/** What every listing brings: tour, model, plan, walk. */
export const EVERY_ICON = { tour: View, model: Box, plan: Ruler, walk: Route } as const;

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
