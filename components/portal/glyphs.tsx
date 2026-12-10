import type { ReactNode } from 'react';

/**
 * The portal's own icons (lote P1.1, docs/portal-arte.md): drawn for it on a 24 grid, 1.5 px stroke with round ends and
 * joins, 2 px of air around, in the line of an architect's drawing. No icon library in the portal: `lucide-react` stays
 * for the rest of the site. Use `<I.search size={18} aria-hidden />`; an icon that means something on its own needs a
 * text next to it or an `aria-label` on its button, never on the icon.
 */
export interface GlyphProps {
  size?: number;
  className?: string;
  'aria-hidden'?: boolean | 'true';
  strokeWidth?: number;
}
export type PortalIcon = (props: GlyphProps) => ReactNode;

const glyph = (body: ReactNode): PortalIcon =>
  function Glyph({ size = 20, className, strokeWidth = 1.5 }: GlyphProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        focusable="false"
        className={`pp-glyph ${className ?? ''}`}
      >
        {body}
      </svg>
    );
  };

const p = (d: string) => <path d={d} />;

export const I = {
  // ---- Moving around
  arrowRight: glyph(p('M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5')),
  arrowUpRight: glyph(p('M7 17 17 7M8.5 7H17v8.5')),
  chevronRight: glyph(p('m9.5 6 6 6-6 6')),
  chevronLeft: glyph(p('m14.5 6-6 6 6 6')),
  chevronDown: glyph(p('m6 9.5 6 6 6-6')),
  check: glyph(p('m5 12.5 4.5 4.5L19 7.5')),
  close: glyph(p('m6.5 6.5 11 11m0-11-11 11')),
  search: glyph(
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      {p('m15 15 4.5 4.5')}
    </>,
  ),
  reset: glyph(p('M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5V8H8')),
  send: glyph(p('M20.5 3.5 3.5 10.5l7 3 3 7zM10.5 13.5l10-10')),
  chat: glyph(p('M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5zM8.5 11.5h0M12 11.5h0M15.5 11.5h0')),
  list: glyph(p('M9 6.5h10.5M9 12h10.5M9 17.5h10.5M4.5 6.5h.5M4.5 12h.5M4.5 17.5h.5')),
  map: glyph(p('m3.5 6.5 5.5-2.5 6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5zM9 4v13.5M15 6.5V20')),
  pin: glyph(
    <>
      {p('M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z')}
      <circle cx="12" cy="10" r="2.3" />
    </>,
  ),
  save: glyph(p('M7 4.5h10a.5.5 0 0 1 .5.5v14.5L12 16l-5.5 3.5V5a.5.5 0 0 1 .5-.5z')),

  // ---- What every listing brings
  photo: glyph(
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      {p('m3.5 16.5 5-4 4 3.5 3-2.5 5 4')}
    </>,
  ),
  tour: glyph(p('M19.5 12a7.5 7.5 0 1 1-2.2-5.3M17.5 3.3v3.4h-3.4M9 15.5v-3.7l3-2.4 3 2.4v3.7z')),
  model: glyph(p('M12 3.5 19.5 7.5v9L12 20.5l-7.5-4v-9zM4.5 7.5l7.5 4 7.5-4M12 11.5v9')),
  plan: glyph(p('M4 4h16v16H4zM4 11.5h6.5M11 4v6M11 13.5v6.5M14 11.5h6')),
  ruler: glyph(p('M3.8 15.6 15.6 3.8l4.6 4.6L8.4 20.2zM7.5 12l1.8 1.8M10 9.5l1.2 1.2M12.5 7l1.8 1.8')),
  walk: glyph(
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      {p('M8 18h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16')}
    </>,
  ),

  // ---- Auctions
  gavel: glyph(p('M15.4 12.2 18.2 9.4l-5.6-5.6-2.8 2.8zM12.6 9.4 5 17M11.5 20.5h9')),
  clock: glyph(
    <>
      <circle cx="12" cy="12" r="8.5" />
      {p('M12 7.5V12l3 2')}
    </>,
  ),
  people: glyph(
    <>
      <circle cx="9" cy="8.5" r="3" />
      {p('M3.5 19.5a5.5 5.5 0 0 1 11 0M15.6 14.4a4.5 4.5 0 0 1 4.9 4.6')}
      <circle cx="16.5" cy="9.5" r="2.3" />
    </>,
  ),
  paddle: glyph(
    <>
      <circle cx="12" cy="9" r="5.5" />
      {p('M11 14.5h2v6h-2zM10.5 9h3')}
    </>,
  ),

  // ---- A listing's sheet
  gallery: glyph(p('M3.5 10 12 4.5l8.5 5.5M6 9v10.5M18 9v10.5M3.5 19.5h17M10 19.5v-5h4v5')),
  lot: glyph(p('m3.5 18 4.5-8h12.5l-4.5 8zM12 14V3.5l4 2-4 2')),
  expand: glyph(p('M14.5 4.5h5v5M9.5 19.5h-5v-5M19.5 4.5l-6 6M4.5 19.5l6-6')),
  door: glyph(p('M6.5 20.5v-16h11v16M4 20.5h16M14 12v1.5')),
  bed: glyph(
    <>
      {p('M3.5 18.5v-10M3.5 14.5h17v4M20.5 14.5V12a2.5 2.5 0 0 0-2.5-2.5h-7v5')}
      <circle cx="7" cy="12" r="1.6" />
    </>,
  ),
  bath: glyph(p('M3.5 12h17v2.5A4.5 4.5 0 0 1 16 19H8a4.5 4.5 0 0 1-4.5-4.5zM6 12V6.5a2 2 0 0 1 3.6-1.2M7 19l-1 1.5M17 19l1 1.5')),
  toilet: glyph(p('M7 4.5h4.5V11M4.5 11h15a7.5 5 0 0 1-7.5 5H11l-1 4H7.5l.5-4.4A5 5 0 0 1 4.5 11z')),
  car: glyph(
    <>
      {p('M5 16.5V12l1.8-4.2a1.5 1.5 0 0 1 1.4-.9h7.6a1.5 1.5 0 0 1 1.4.9L19 12v4.5zM5 12h14')}
      <circle cx="8" cy="16.5" r="1.5" />
      <circle cx="16" cy="16.5" r="1.5" />
    </>,
  ),
  hourglass: glyph(p('M7 3.5h10M7 20.5h10M8 3.5v2.2a4 4 0 0 0 2 3.5l2 1.3 2-1.3a4 4 0 0 0 2-3.5V3.5M8 20.5v-2.2a4 4 0 0 1 2-3.5l2-1.3 2 1.3a4 4 0 0 1 2 3.5v2.2')),
  compass: glyph(
    <>
      <circle cx="12" cy="12" r="8.5" />
      {p('M14.8 9.2 13 13l-3.8 1.8L11 11z')}
    </>,
  ),

  // ---- Features
  pool: glyph(p('M3.5 9.5c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.3 0 2.8-1.2 4.3 0 2.8 1.2 4.2 0M3.5 14.5c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.3 0 2.8-1.2 4.3 0 2.8 1.2 4.2 0')),
  deck: glyph(p('M6.5 7h11l3 10h-17zM10.2 7l-1 10M13.8 7l1 10M5 12h14M5.5 17v2.5M18.5 17v2.5')),
  kitchen: glyph(p('M5 11.5h14M6 11.5v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6M3.5 11.5H5M19 11.5h1.5M9.5 8.5c0-1.5 1-1.5 1-3M13.5 8.5c0-1.5 1-1.5 1-3')),
  wardrobe: glyph(p('M5.5 3.5h13v17h-13zM12 3.5v17M10 11v2M14 11v2')),
  sun: glyph(
    <>
      <circle cx="12" cy="12" r="3.5" />
      {p('M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6')}
    </>,
  ),
  tree: glyph(p('M12 20.5V14M7 10a5 5 0 1 1 10 0c0 2.5-2.2 4-5 4s-5-1.5-5-4zM8 20.5h8')),
  balcony: glyph(p('M8 13.5v-8h8v8M5 13.5h14M5 20.5h14M7 13.5v7M10.3 13.5v7M13.7 13.5v7M17 13.5v7')),
  riverView: glyph(p('M3.5 13.5h17M7 13.5a5 5 0 0 1 10 0M4.5 17.5c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0')),
  armchair: glyph(p('M6 11V8a2.5 2.5 0 0 1 2.5-2.5h7A2.5 2.5 0 0 1 18 8v3M4.5 11.5a1.5 1.5 0 0 1 3 0v2h9v-2a1.5 1.5 0 0 1 3 0v6h-15zM6 17.5v2M18 17.5v2')),
  shield: glyph(p('m12 3.5 7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2.2 2.2 4.3-4.2')),
  fence: glyph(p('M6 20.5V7l1.5-2L9 7v13.5M15 20.5V7l1.5-2L18 7v13.5M3.5 10.5h17M3.5 16h17')),
  flame: glyph(p('M12 20.5c-3.3 0-5.5-2.2-5.5-5.2 0-3.3 3-5 3.5-8.8 2.2 1.4 3 3 3 4.6.8-.6 1.4-1.5 1.6-2.6 1.8 1.6 2.9 3.6 2.9 5.9 0 3.6-2.3 6.1-5.5 6.1z')),
  tall: glyph(p('M4 3.5h16M4 20.5h16M12 7v10M9.5 9.5 12 7l2.5 2.5M9.5 14.5 12 17l2.5-2.5')),
  // The 3D viewer's controls (lote P2.3).
  info: glyph(p('M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 11v5.5M12 7.8h0')),
  shrink: glyph(p('M19.5 9.5h-5v-5M4.5 14.5h5v5M14.5 9.5l5-5M9.5 14.5l-5 5')),
  orbit: glyph(p('M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM20.5 12c0 2.5-3.8 4.5-8.5 4.5S3.5 14.5 3.5 12 7.3 7.5 12 7.5c2.6 0 4.9.6 6.5 1.6M16.6 6.8l2 2.3-2.4 1.6')),
  play: glyph(p('M8 5.5v13l10-6.5z')),
  pause: glyph(p('M8.5 5.5v13M15.5 5.5v13')),
  turnLeft: glyph(p('M5 12a7 7 0 1 0 2-4.9M5 4.5v3.5h3.5')),
  turnRight: glyph(p('M19 12a7 7 0 1 1-2-4.9M19 4.5v3.5h-3.5')),
  zoomIn: glyph(p('M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5l-5-5M10.5 7.5v6M7.5 10.5h6')),
  zoomOut: glyph(p('M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5l-5-5M7.5 10.5h6')),
  trash: glyph(p('M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13M10.5 10.5v6M13.5 10.5v6')),
  undo: glyph(p('M9 14.5 4.5 10 9 5.5M4.5 10h10a5 5 0 0 1 0 10H11')),
} satisfies Record<string, PortalIcon>;

export type IconName = keyof typeof I;
