'use client';

import { Box, Route, View } from 'lucide-react';
import { VIEWER_MODE_EVENT, type ViewerMode } from '@/components/homes/HomeViewer';

/**
 * The listing's pictures as a mosaic (the cover big, four beside it; a swipeable row on phones) with three ways into the
 * 3D below: each button picks the viewer's mode and brings it into view.
 */
export function ListingGallery({
  shots,
  demo,
  text,
}: {
  shots: { src: string; alt: string }[];
  demo: string;
  text: { label: string; tour: string; model: string; walk: string };
}) {
  const open = (m: ViewerMode) => {
    window.dispatchEvent(new CustomEvent(VIEWER_MODE_EVENT, { detail: m }));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('recorrido')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <section className="pp-gallery" aria-label={text.label}>
      <ul className="pp-gallery-grid">
        {shots.map((s, i) => (
          <li key={s.src} data-cover={i === 0 ? 'true' : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static export: pre-sized WebP renders */}
            <img src={s.src} alt={s.alt} width={1280} height={800} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" />
          </li>
        ))}
      </ul>
      <span className="pp-demo pp-gallery-demo">{demo}</span>
      <div className="pp-gallery-actions">
        <button type="button" onClick={() => open('tour')}>
          <View aria-hidden size={16} />
          {text.tour}
        </button>
        <button type="button" onClick={() => open('model')}>
          <Box aria-hidden size={16} />
          {text.model}
        </button>
        <button type="button" onClick={() => open('walk')}>
          <Route aria-hidden size={16} />
          {text.walk}
        </button>
      </div>
    </section>
  );
}
