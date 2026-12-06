'use client';

import { useMemo, useState } from 'react';
import { Box, Image as ImageIcon, LayoutGrid, Route, View } from 'lucide-react';
import { HOMES } from '@/lib/homes';
import { PlanView } from '@/components/homes/PlanView';

export interface CardData {
  id: string;
  href: string;
  name: string;
  barrio: string;
  title: string;
  op: 'venta' | 'alquiler' | 'subasta';
  type: 'casa' | 'departamento' | 'ph';
  opLabel: string;
  typeLabel: string;
  price: string;
  priceNote?: string;
  facts: string[];
  photo: string;
  photoAlt: string;
  planAlt: string;
  ambientes: number;
  covered: number;
  live: boolean;
}

export interface BrowserText {
  label: string;
  op: string;
  type: string;
  rooms: string;
  sort: string;
  all: string;
  allTypes: string;
  anyRooms: string;
  roomsMin: string;
  sortFeatured: string;
  sortArea: string;
  sortRooms: string;
  /** «{n} propiedades» for 1 and for many: `one` and `other`, with `#` for the number. */
  results: { one: string; other: string };
  empty: string;
  reset: string;
  ops: Record<CardData['op'], string>;
  types: Record<CardData['type'], string>;
  card: { photo: string; plan: string; view: string; tour: string; model: string; fullPlan: string; live: string };
  demoBadge: string;
}

type Sort = 'featured' | 'area' | 'rooms';

/**
 * The portal's search (`/<locale>/propiedades/`): operation, type and rooms filter the listings in place, and the order
 * can change. Each card shows the 3D model's picture or, with its switch, the floor plan. All in the browser: there are
 * four fictitious listings and nothing is asked of a server.
 */
export function Browser({ cards, text }: { cards: CardData[]; text: BrowserText }) {
  const [op, setOp] = useState<CardData['op'] | 'all'>('all');
  const [type, setType] = useState<CardData['type'] | 'all'>('all');
  const [rooms, setRooms] = useState(0);
  const [sort, setSort] = useState<Sort>('featured');
  const [plans, setPlans] = useState<Record<string, boolean>>({});

  const shown = useMemo(() => {
    const list = cards.filter((c) => (op === 'all' || c.op === op) && (type === 'all' || c.type === type) && c.ambientes >= rooms);
    if (sort === 'area') list.sort((a, b) => b.covered - a.covered);
    if (sort === 'rooms') list.sort((a, b) => b.ambientes - a.ambientes || b.covered - a.covered);
    return list;
  }, [cards, op, type, rooms, sort]);

  const count = (shown.length === 1 ? text.results.one : text.results.other).replace('#', String(shown.length));
  const reset = () => {
    setOp('all');
    setType('all');
    setRooms(0);
  };

  return (
    <div className="pt-browser">
      <div role="search" aria-label={text.label} className="pt-filters">
        <div role="group" aria-label={text.op} className="pt-seg">
          {(['all', 'venta', 'alquiler', 'subasta'] as const).map((o) => (
            <button key={o} type="button" aria-pressed={op === o} onClick={() => setOp(o)}>
              {o === 'all' ? text.all : text.ops[o]}
            </button>
          ))}
        </div>
        <div className="pt-selects">
          <label className="pt-select">
            <span className="label">{text.type}</span>
            <select value={type} onChange={(e) => setType(e.target.value as CardData['type'] | 'all')}>
              <option value="all">{text.allTypes}</option>
              {(['casa', 'departamento', 'ph'] as const).map((t) => (
                <option key={t} value={t}>
                  {text.types[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="pt-select">
            <span className="label">{text.rooms}</span>
            <select value={rooms} onChange={(e) => setRooms(Number(e.target.value))}>
              <option value={0}>{text.anyRooms}</option>
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {text.roomsMin.replace('{n}', String(n))}
                </option>
              ))}
            </select>
          </label>
          <label className="pt-select">
            <span className="label">{text.sort}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="featured">{text.sortFeatured}</option>
              <option value="area">{text.sortArea}</option>
              <option value="rooms">{text.sortRooms}</option>
            </select>
          </label>
        </div>
      </div>

      <p className="pt-count readout" aria-live="polite">
        {count}
      </p>

      {shown.length ? (
        <ul className="pt-grid">
          {shown.map((c) => {
            const plan = !!plans[c.id];
            return (
              <li key={c.id} className="pt-card">
                <div className="pt-card-media">
                  {plan ? (
                    <div className="pt-card-plan">
                      <PlanView home={HOMES[c.id]} variant="card" title={c.planAlt} />
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- static export: the pictures are pre-sized WebP files
                    <img src={c.photo} alt={c.photoAlt} width={1280} height={800} loading="lazy" decoding="async" />
                  )}
                  <div className="pt-card-tags">
                    <span className="pt-tag" data-op={c.op}>
                      {c.live ? text.card.live : c.opLabel}
                    </span>
                    <span className="site-demo">{text.demoBadge}</span>
                  </div>
                  <div role="group" aria-label={c.name} className="pt-card-switch">
                    <button type="button" aria-pressed={!plan} onClick={() => setPlans((p) => ({ ...p, [c.id]: false }))}>
                      <ImageIcon aria-hidden size={14} />
                      {text.card.photo}
                    </button>
                    <button type="button" aria-pressed={plan} onClick={() => setPlans((p) => ({ ...p, [c.id]: true }))}>
                      <LayoutGrid aria-hidden size={14} />
                      {text.card.plan}
                    </button>
                  </div>
                </div>
                <div className="pt-card-body">
                  <p className="pt-card-price">
                    <span className="readout">{c.price}</span>
                    {c.priceNote ? <span className="pt-card-note">{c.priceNote}</span> : null}
                  </p>
                  <h3 className="pt-card-title">
                    <a href={c.href} className="pt-card-link">
                      {c.title}
                    </a>
                  </h3>
                  <p className="pt-card-place">
                    {c.typeLabel} · {c.name} · {c.barrio}
                  </p>
                  <ul className="pt-card-facts">
                    {c.facts.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <ul className="pt-card-has" aria-label={text.card.view}>
                    <li>
                      <View aria-hidden size={14} />
                      {text.card.tour}
                    </li>
                    <li>
                      <Box aria-hidden size={14} />
                      {text.card.model}
                    </li>
                    <li>
                      <Route aria-hidden size={14} />
                      {text.card.fullPlan}
                    </li>
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="pt-empty">
          <p>{text.empty}</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
            {text.reset}
          </button>
        </div>
      )}
    </div>
  );
}
