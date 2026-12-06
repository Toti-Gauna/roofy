'use client';

import { useState } from 'react';
import { Image as ImageIcon, LayoutGrid, MapPin, View } from 'lucide-react';
import { HOMES } from '@/lib/homes';
import { PlanView } from '@/components/homes/PlanView';
import type { CardData, CardText } from './data';
import { FACT_ICON } from './icons';
import { Still } from './Still';

/**
 * A listing in the portal's results: the picture (or, with its switch, the floor plan), the price, the title, where it
 * is and four facts. The whole card is one link (a stretched link); the switch keeps its own clicks.
 */
export function ListingCard({
  card,
  text,
  active,
  onFocusCard,
  sizes = 'lg',
}: {
  card: CardData;
  text: CardText;
  active?: boolean;
  /** The card under the pointer or the keyboard (the map lights its pin). */
  onFocusCard?: (id: string | null) => void;
  sizes?: 'lg' | 'sm';
}) {
  const [plan, setPlan] = useState(false);
  return (
    <article
      className="pp-card"
      data-active={active ? 'true' : undefined}
      data-size={sizes}
      onPointerEnter={() => onFocusCard?.(card.id)}
      onPointerLeave={() => onFocusCard?.(null)}
      onFocus={() => onFocusCard?.(card.id)}
      onBlur={() => onFocusCard?.(null)}
    >
      <div className="pp-card-media">
        {plan ? (
          <div className="pp-card-plan">
            <PlanView home={HOMES[card.id]} variant="card" title={card.planAlt} />
          </div>
        ) : (
          <Still set={card.photo} alt={card.photoAlt} sizes={sizes === 'sm' ? '(min-width: 900px) 380px, (min-width: 640px) 50vw, 100vw' : '(min-width: 1100px) 340px, (min-width: 640px) 50vw, 100vw'} />
        )}
        <div className="pp-card-tags">
          <span className="pp-pill pp-pill-glass" data-op={card.op}>
            {card.opLabel}
          </span>
          <span className="pp-pill pp-pill-glass">
            <View aria-hidden size={13} />
            {text.tour3d}
          </span>
        </div>
        <span className="pp-demo pp-card-demo">{text.demo}</span>
        {sizes === 'lg' ? (
          <div role="group" aria-label={card.name} className="pp-card-switch">
            <button type="button" aria-pressed={!plan} onClick={() => setPlan(false)}>
              <ImageIcon aria-hidden size={14} />
              {text.photo}
            </button>
            <button type="button" aria-pressed={plan} onClick={() => setPlan(true)}>
              <LayoutGrid aria-hidden size={14} />
              {text.plan}
            </button>
          </div>
        ) : null}
      </div>
      <div className="pp-card-body">
        <p className="pp-card-price">
          <span className="pp-price">{card.price}</span>
          {card.priceNote ? <span className="pp-card-note">{card.priceNote}</span> : null}
        </p>
        <h3 className="pp-card-title">
          <a href={card.href} className="pp-card-link" aria-label={text.open.replace('{name}', `${card.name}: ${card.title}`)}>
            {card.title}
          </a>
        </h3>
        <p className="pp-card-place">
          <MapPin aria-hidden size={14} />
          {card.name} · {card.place}
        </p>
        <ul className="pp-card-facts">
          {card.facts.map((f) => {
            const Icon = FACT_ICON[f.key];
            return (
              <li key={f.key}>
                <Icon aria-hidden size={15} />
                {f.text}
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
