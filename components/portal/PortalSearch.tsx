'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { I } from './glyphs';
import type { Must } from '@/lib/homes/concierge';
import type { Operation, PropertyType } from '@/lib/homes/listings';
import { CityMap } from './CityMap';
import type { CardData, CardText, StillSet } from './data';
import { Still } from './Still';
import { EVERY_ICON } from './icons';
import { ListingCard } from './ListingCard';
import { useSectionEntry } from './Enter';
import { Plate, useRunWhileSeen } from './Plates';
import { Listbox } from './Listbox';
import { useMyList } from './myList';
import { Segmented } from './Segmented';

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
    cleared: string;
    undo: string;
    mine: string;
    /** `one` and `other`, with `#` for the number. */
    mineCount: { one: string; other: string };
    mineOnly: string;
    mineAll: string;
    mineClear: string;
    mineNote: string;
    mineEmpty: string;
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

/** How long «Deshacer» stays after the filters are cleared, and a chip takes to leave. */
const UNDO_MS = 6000;
const LEAVE_MS = 200;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  const [leaving, setLeaving] = useState<string[]>([]);
  const [undo, setUndo] = useState<Filters | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);
  const [mineUndo, setMineUndo] = useState<string[] | null>(null);
  const mine = useMyList();
  const resultsRef = useRef<HTMLElement>(null);
  const includesRef = useRunWhileSeen<HTMLDivElement>();
  useSectionEntry(resultsRef);

  const toResults = useCallback(() => {
    resultsRef.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  }, []);

  // «Deshacer» goes away by itself.
  useEffect(() => {
    if (!undo && !mineUndo) return;
    const t = window.setTimeout(() => {
      setUndo(null);
      setMineUndo(null);
    }, UNDO_MS);
    return () => window.clearTimeout(t);
  }, [undo, mineUndo]);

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
        filters.must.every((m) => hasMust(c, m)) &&
        (!onlyMine || mine.ids.includes(c.id)),
    );
    if (sort === 'area') list.sort((a, b) => b.covered - a.covered);
    if (sort === 'rooms') list.sort((a, b) => b.ambientes - a.ambientes || b.covered - a.covered);
    return list;
  }, [cards, filters, sort, onlyMine, mine.ids]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({ op: draft.op, type: draft.type || null, rooms: draft.rooms, zone: draft.zone || null, must: [] });
    setUndo(null);
    toResults();
  };

  /** A chip leaves (fades and shrinks), then its filter goes. */
  const drop = (keys: string[], then: () => void) => {
    if (reduced()) return then();
    setLeaving(keys);
    window.setTimeout(() => {
      setLeaving([]);
      then();
    }, LEAVE_MS);
  };
  const clearAll = () => {
    const before = filters;
    drop(
      active.map((a) => a.key),
      () => {
        setFilters(NONE);
        setUndo(before);
      },
    );
  };
  const clearMine = () => {
    setMineUndo(mine.ids);
    setOnlyMine(false);
    mine.clear();
  };

  /** Lista ↔ Mapa on narrow screens: one view gives way to the other (View Transitions, where the browser has them). */
  const switchView = (v: 'list' | 'map') => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!doc.startViewTransition || reduced()) return setView(v);
    document.documentElement.dataset.ppTo = v;
    const done = doc.startViewTransition(() => flushSync(() => setView(v))) as { finished?: Promise<void> };
    done.finished?.finally(() => delete document.documentElement.dataset.ppTo);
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
  const tabs: { value: Operation; label: string }[] = [
    { value: 'venta', label: text.hero.buy },
    { value: 'alquiler', label: text.hero.rent },
    { value: 'subasta', label: text.hero.auctions },
  ];
  const mineCount = (mine.ids.length === 1 ? text.results.mineCount.one : text.results.mineCount.other).replace('#', String(mine.ids.length));

  return (
    <>
      <section className="pp-hero container-x" aria-labelledby="pp-hero-title">
        <div className="pp-hero-frame">
          <Still set={heroImage} alt={heroAlt} sizes="(min-width: 1240px) 1176px, calc(100vw - 32px)" className="pp-hero-img" priority />
          <div className="pp-hero-shade" aria-hidden />
          <div className="pp-hero-copy">{heroCopy}</div>
        </div>

        <form className="pp-search" role="search" aria-label={text.hero.search} onSubmit={submit}>
          <Segmented options={tabs} value={draft.op} onChange={(op) => setDraft((d) => ({ ...d, op }))} label={text.hero.tabs} className="pp-search-tabs" />
          <div className="pp-search-fields">
            <Listbox
              label={text.hero.type}
              value={draft.type}
              onChange={(type) => setDraft((d) => ({ ...d, type }))}
              options={[{ value: '' as const, label: text.hero.anyType }, ...(['casa', 'departamento', 'ph'] as const).map((t) => ({ value: t, label: text.types[t] }))]}
            />
            <Listbox
              label={text.hero.rooms}
              value={draft.rooms}
              onChange={(rooms) => setDraft((d) => ({ ...d, rooms }))}
              options={[{ value: 0, label: text.hero.anyRooms }, ...[2, 3, 4, 5].map((n) => ({ value: n, label: text.hero.roomsMin.replace('{n}', String(n)) }))]}
            />
            <Listbox
              label={text.hero.barrio}
              value={draft.zone}
              onChange={(zone) => setDraft((d) => ({ ...d, zone }))}
              options={[{ value: '', label: text.hero.anyBarrio }, ...cards.map((c) => ({ value: c.id, label: c.barrio }))]}
            />
            <button type="submit" className="pp-btn pp-btn-solid pp-search-go">
              <I.search aria-hidden size={18} />
              {text.hero.go}
            </button>
          </div>
        </form>

        <div className="pp-includes" ref={includesRef}>
          <p>{text.hero.includes}</p>
          <ul>
            {(Object.keys(EVERY_ICON) as (keyof typeof EVERY_ICON)[]).map((k) => (
              <li key={k}>
                <Plate kind={k} />
                {text.hero.badges[k]}
              </li>
            ))}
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
            <Listbox
              inline
              label={text.results.sort}
              value={sort}
              onChange={setSort}
              options={[
                { value: 'featured' as Sort, label: text.results.sortFeatured },
                { value: 'area' as Sort, label: text.results.sortArea },
                { value: 'rooms' as Sort, label: text.results.sortRooms },
              ]}
            />
            <Segmented
              size="sm"
              label={text.results.view}
              className="pp-view-switch"
              value={view}
              onChange={switchView}
              options={[
                {
                  value: 'list',
                  label: (
                    <>
                      <I.list aria-hidden size={16} />
                      {text.results.list}
                    </>
                  ),
                },
                {
                  value: 'map',
                  label: (
                    <>
                      <I.map aria-hidden size={16} />
                      {text.results.map}
                    </>
                  ),
                },
              ]}
            />
          </div>
        </div>

        {active.length ? (
          <ul className="pp-active">
            {active.map((a) => (
              <li key={a.key} data-leaving={leaving.includes(a.key) ? 'true' : undefined}>
                <button type="button" onClick={() => drop([a.key], a.clear)}>
                  {a.label}
                  <I.close aria-hidden size={14} />
                  <span className="sr-only">×</span>
                </button>
              </li>
            ))}
            <li>
              <button type="button" className="pp-active-reset" onClick={clearAll}>
                {text.results.reset}
              </button>
            </li>
          </ul>
        ) : undo || mineUndo ? (
          <p className="pp-undo" role="status">
            {undo ? text.results.cleared : text.results.mineClear}
            <button
              type="button"
              onClick={() => {
                if (undo) setFilters(undo);
                if (mineUndo) mine.restore(mineUndo);
                setUndo(null);
                setMineUndo(null);
              }}
            >
              <I.reset aria-hidden size={15} />
              {text.results.undo}
            </button>
          </p>
        ) : null}

        {mine.ids.length || onlyMine ? (
          <div className="pp-mine">
            <I.save aria-hidden size={18} />
            <span className="pp-mine-count">
              {text.results.mine} · {mineCount}
            </span>
            <button type="button" className="pp-mine-toggle" aria-pressed={onlyMine} onClick={() => setOnlyMine((o) => !o)}>
              {onlyMine ? text.results.mineAll : text.results.mineOnly}
            </button>
            {mine.ids.length ? (
              <button type="button" className="pp-mine-clear" onClick={clearMine}>
                {text.results.mineClear}
              </button>
            ) : null}
            <span className="pp-mine-note">{text.results.mineNote}</span>
          </div>
        ) : null}

        <div className="pp-results-body">
          <div className="pp-results-list">
            {shown.length ? (
              <ul className="pp-grid">
                {shown.map((c) => (
                  <li key={c.id} data-pp-item="deal">
                    <ListingCard card={c} text={cardText} active={hover === c.id} onFocusCard={setHover} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="pp-empty">
                <p>{onlyMine && !mine.ids.length ? text.results.mineEmpty : text.results.empty}</p>
                <button
                  type="button"
                  className="pp-btn pp-btn-line"
                  onClick={() => {
                    setFilters(NONE);
                    setOnlyMine(false);
                  }}
                >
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
