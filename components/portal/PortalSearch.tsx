'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { List, Map as MapIcon, Search, X } from 'lucide-react';
import type { Must } from '@/lib/homes/concierge';
import type { Operation, PropertyType } from '@/lib/homes/listings';
import { CityMap } from './CityMap';
import type { CardData, CardText, StillSet } from './data';
import { Still } from './Still';
import { EVERY_ICON } from './icons';
import { ListingCard } from './ListingCard';
import { useSectionEntry } from './Enter';

export interface SearchText {
  hero: {
    search: string;
    tabs: string;
    buy: string;
    rent: string;
    auctions: string;
    type: string;
    anyType: string;
    rooms: string;
    anyRooms: string;
    /** «{n} o más». */
    roomsMin: string;
    barrio: string;
    anyBarrio: string;
    go: string;
    includes: string;
    badges: Record<keyof typeof EVERY_ICON, string>;
  };
  results: {
    title: string;
    /** `one` and `other`, with `#` for the number. */
    count: { one: string; other: string };
    sort: string;
    sortFeatured: string;
    sortArea: string;
    sortRooms: string;
    view: string;
    list: string;
    map: string;
    empty: string;
    reset: string;
    mapLabel: string;
    mapNote: string;
    river: string;
    park: string;
  };
  types: Record<PropertyType, string>;
  ops: Record<Operation, string>;
  must: Record<Must, string>;
  /** «{n} o más ambientes». */
  wishRooms: string;
}

/** What the finder (or a link) asks the results to show. */
export interface WishEvent {
  op?: Operation;
  type?: PropertyType;
  rooms?: number;
  must?: Must[];
}
export const WISH_EVENT = 'pp:wish';

type Sort = 'featured' | 'area' | 'rooms';
interface Filters {
  op: Operation | null;
  type: PropertyType | null;
  rooms: number;
  zone: string | null;
  must: Must[];
}
const NONE: Filters = { op: null, type: null, rooms: 0, zone: null, must: [] };
const HASH_OP: Record<string, Operation> = { '#comprar': 'venta', '#alquilar': 'alquiler' };

const hasMust = (c: CardData, m: Must) => (m === 'cochera' ? c.cocheras > 0 : c.features.includes(m));

/**
 * The portal's opening and results (`/<locale>/propiedades/`): the big picture with the search (operation, type, rooms,
 * neighborhood), then the listings with the illustrated map beside them (a List / Map switch on narrow screens). The
 * finder below (`Finder`) and the header's «Comprar» / «Alquilar» (`#comprar`, `#alquilar`) set the same filters.
 * Everything happens in the browser: four fictitious listings, nothing asked of a server.
 */
export function PortalSearch({
  cards,
  cardText,
  text,
  barrios,
  heroImage,
  heroAlt,
  heroCopy,
}: {
  cards: CardData[];
  cardText: CardText;
  text: SearchText;
  barrios: { x: number; y: number; name: string }[];
  heroImage: StillSet;
  heroAlt: string;
  heroCopy: React.ReactNode;
}) {
  const [draft, setDraft] = useState<{ op: Operation; type: PropertyType | ''; rooms: number; zone: string }>({ op: 'venta', type: '', rooms: 0, zone: '' });
  const [filters, setFilters] = useState<Filters>(NONE);
  const [sort, setSort] = useState<Sort>('featured');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [hover, setHover] = useState<string | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  useSectionEntry(resultsRef);

  const toResults = useCallback(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultsRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, []);

  // The header's «Comprar» / «Alquilar», and the finder's «Verlas en el listado».
  useEffect(() => {
    const fromHash = () => {
      const op = HASH_OP[window.location.hash];
      if (!op) return;
      setFilters({ ...NONE, op });
      setDraft((d) => ({ ...d, op }));
      requestAnimationFrame(toResults);
    };
    const fromWish = (e: Event) => {
      const w = (e as CustomEvent<WishEvent>).detail;
      setFilters({ op: w.op ?? null, type: w.type ?? null, rooms: w.rooms ?? 0, zone: null, must: w.must ?? [] });
      requestAnimationFrame(toResults);
    };
    const first = requestAnimationFrame(fromHash);
    window.addEventListener('hashchange', fromHash);
    window.addEventListener(WISH_EVENT, fromWish);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener('hashchange', fromHash);
      window.removeEventListener(WISH_EVENT, fromWish);
    };
  }, [toResults]);

  const shown = useMemo(() => {
    const list = cards.filter(
      (c) =>
        (!filters.op || c.op === filters.op) &&
        (!filters.type || c.type === filters.type) &&
        c.ambientes >= filters.rooms &&
        (!filters.zone || c.id === filters.zone) &&
        filters.must.every((m) => hasMust(c, m)),
    );
    if (sort === 'area') list.sort((a, b) => b.covered - a.covered);
    if (sort === 'rooms') list.sort((a, b) => b.ambientes - a.ambientes || b.covered - a.covered);
    return list;
  }, [cards, filters, sort]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({ op: draft.op, type: draft.type || null, rooms: draft.rooms, zone: draft.zone || null, must: [] });
    toResults();
  };

  const active: { key: string; label: string; clear: () => void }[] = [];
  if (filters.op) active.push({ key: 'op', label: text.ops[filters.op], clear: () => setFilters((f) => ({ ...f, op: null })) });
  if (filters.type) active.push({ key: 'type', label: text.types[filters.type], clear: () => setFilters((f) => ({ ...f, type: null })) });
  if (filters.rooms) active.push({ key: 'rooms', label: text.wishRooms.replace('{n}', String(filters.rooms)), clear: () => setFilters((f) => ({ ...f, rooms: 0 })) });
  if (filters.zone) {
    const c = cards.find((x) => x.id === filters.zone);
    if (c) active.push({ key: 'zone', label: c.barrio, clear: () => setFilters((f) => ({ ...f, zone: null })) });
  }
  for (const m of filters.must) active.push({ key: m, label: text.must[m], clear: () => setFilters((f) => ({ ...f, must: f.must.filter((x) => x !== m) })) });

  const count = (shown.length === 1 ? text.results.count.one : text.results.count.other).replace('#', String(shown.length));
  const tabs: [Operation, string][] = [
    ['venta', text.hero.buy],
    ['alquiler', text.hero.rent],
    ['subasta', text.hero.auctions],
  ];

  return (
    <>
      <section className="pp-hero container-x" aria-labelledby="pp-hero-title">
        <div className="pp-hero-frame">
          <Still set={heroImage} alt={heroAlt} sizes="(min-width: 1240px) 1176px, calc(100vw - 32px)" className="pp-hero-img" priority />
          <div className="pp-hero-shade" aria-hidden />
          <div className="pp-hero-copy">{heroCopy}</div>
        </div>

        <form className="pp-search" role="search" aria-label={text.hero.search} onSubmit={submit}>
          <div role="radiogroup" aria-label={text.hero.tabs} className="pp-search-tabs">
            {tabs.map(([op, label]) => (
              <button key={op} type="button" role="radio" aria-checked={draft.op === op} onClick={() => setDraft((d) => ({ ...d, op }))}>
                {label}
              </button>
            ))}
          </div>
          <div className="pp-search-fields">
            <label className="pp-field">
              <span>{text.hero.type}</span>
              <select value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value as PropertyType | '' }))}>
                <option value="">{text.hero.anyType}</option>
                {(['casa', 'departamento', 'ph'] as const).map((t) => (
                  <option key={t} value={t}>
                    {text.types[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-field">
              <span>{text.hero.rooms}</span>
              <select value={draft.rooms} onChange={(e) => setDraft((d) => ({ ...d, rooms: Number(e.target.value) }))}>
                <option value={0}>{text.hero.anyRooms}</option>
                {[2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {text.hero.roomsMin.replace('{n}', String(n))}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-field">
              <span>{text.hero.barrio}</span>
              <select value={draft.zone} onChange={(e) => setDraft((d) => ({ ...d, zone: e.target.value }))}>
                <option value="">{text.hero.anyBarrio}</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.barrio}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="pp-btn pp-btn-solid pp-search-go">
              <Search aria-hidden size={18} />
              {text.hero.go}
            </button>
          </div>
        </form>

        <div className="pp-includes">
          <p>{text.hero.includes}</p>
          <ul>
            {(Object.keys(EVERY_ICON) as (keyof typeof EVERY_ICON)[]).map((k) => {
              const Icon = EVERY_ICON[k];
              return (
                <li key={k}>
                  <Icon aria-hidden size={16} />
                  {text.hero.badges[k]}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section ref={resultsRef} id="resultados" className="pp-results container-x" aria-labelledby="pp-results-title" data-view={view}>
        <div className="pp-results-head" data-pp-item="rise">
          <div>
            <h2 id="pp-results-title" className="pp-h2">
              {text.results.title}
            </h2>
            <p className="pp-count" aria-live="polite">
              {count}
            </p>
          </div>
          <div className="pp-results-tools">
            <label className="pp-field pp-field-inline">
              <span>{text.results.sort}</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="featured">{text.results.sortFeatured}</option>
                <option value="area">{text.results.sortArea}</option>
                <option value="rooms">{text.results.sortRooms}</option>
              </select>
            </label>
            <div role="group" aria-label={text.results.view} className="pp-seg pp-view-switch">
              <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
                <List aria-hidden size={16} />
                {text.results.list}
              </button>
              <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
                <MapIcon aria-hidden size={16} />
                {text.results.map}
              </button>
            </div>
          </div>
        </div>

        {active.length ? (
          <ul className="pp-active">
            {active.map((a) => (
              <li key={a.key}>
                <button type="button" onClick={a.clear}>
                  {a.label}
                  <X aria-hidden size={14} />
                  <span className="sr-only">×</span>
                </button>
              </li>
            ))}
            <li>
              <button type="button" className="pp-active-reset" onClick={() => setFilters(NONE)}>
                {text.results.reset}
              </button>
            </li>
          </ul>
        ) : null}

        <div className="pp-results-body">
          <div className="pp-results-list">
            {shown.length ? (
              <ul className="pp-grid">
                {shown.map((c) => (
                  <li key={c.id} data-pp-item="rise">
                    <ListingCard card={c} text={cardText} active={hover === c.id} onFocusCard={setHover} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="pp-empty">
                <p>{text.results.empty}</p>
                <button type="button" className="pp-btn pp-btn-line" onClick={() => setFilters(NONE)}>
                  {text.results.reset}
                </button>
              </div>
            )}
          </div>
          <div className="pp-results-map">
            <CityMap
              pins={shown.map((c) => ({ id: c.id, x: c.map[0], y: c.map[1], label: c.price, name: `${c.name}: ${c.price}`, href: c.href, active: hover === c.id }))}
              barrios={barrios}
              text={{ label: text.results.mapLabel, note: text.results.mapNote, river: text.results.river, park: text.results.park }}
              onPin={setHover}
            />
          </div>
        </div>
      </section>
    </>
  );
}
