'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { I } from './glyphs';
import { HOMES } from '@/lib/homes';
import { PlanView } from '@/components/homes/PlanView';
import type { CardData, CardText } from './data';
import { FACT_ICON } from './icons';
import { useMyList } from './myList';
import { Still } from './Still';
import { Tally } from './Tally';

/** Moved this far, a press on the pictures is a drag, not a click. */
const DRAG_PX = 6;

/**
 * A listing in the portal's results (lote P1.3, «tarjeta 2.0»):
 *
 * - A carousel to swipe or drag: its pictures, the cut-away model turning (a 12-frame strip stepped with CSS, only while
 *   the frame is seen: no WebGL per card) and the floor plan (drawn only once the visitor gets near it).
 * - «Guardar» puts it in «Mi lista» (this device only, `myList.ts`).
 * - The price counts up the first time the card is seen.
 *
 * The whole card is one link (the title, stretched). The carousel is for pointers: its pictures and arrows are left
 * out of the tab order and of the accessibility tree, since the listing's page has the full gallery; «Guardar» keeps
 * its own button.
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
  const list = useMyList();
  const saved = list.has(card.id);
  const [said, setSaid] = useState('');
  const track = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [far, setFar] = useState(0);
  // The next frame loads once the visitor shows interest (pointer over, a touch, focus), never all at once.
  const [warm, setWarm] = useState(false);
  const loads = (i: number) => i <= far || (warm && i === far + 1);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const total = card.slides.length + 2;
  const planAt = total - 1;
  const named = (s: string) => s.replace('{name}', card.name);
  const pictureSizes = sizes === 'sm' ? '(min-width: 900px) 380px, (min-width: 640px) 50vw, 100vw' : '(min-width: 1100px) 340px, (min-width: 640px) 50vw, 100vw';

  // The model turns only while its frame is on screen.
  useEffect(() => {
    const el = spinRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-run', e.isIntersecting), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setAt(i);
    setFar((f) => Math.max(f, i));
  };
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: Math.max(0, Math.min(total - 1, i)) * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
  };

  // A mouse drags the pictures like a finger does (touch scrolls natively).
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = track.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < DRAG_PX) return;
    if (!d.moved) {
      d.moved = true;
      el.setPointerCapture(e.pointerId);
      el.dataset.dragging = 'true';
    }
    el.scrollLeft = d.left - dx;
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = track.current;
    if (!d || !el) return;
    if (d.moved) {
      el.releasePointerCapture(e.pointerId);
      delete el.dataset.dragging;
      const dx = e.clientX - d.x;
      const from = Math.round(d.left / el.clientWidth);
      go(Math.abs(dx) > el.clientWidth * 0.18 ? from - Math.sign(dx) : from);
      // The click that ends a drag is swallowed (onClickCapture), then the drag is over.
      window.setTimeout(() => (drag.current = null), 0);
    } else drag.current = null;
  };

  const toggle = () => {
    setSaid(named(saved ? text.removedNow : text.savedNow));
    list.toggle(card.id);
  };

  return (
    <article
      className="pp-card"
      data-active={active ? 'true' : undefined}
      data-size={sizes}
      onPointerEnter={() => {
        setWarm(true);
        onFocusCard?.(card.id);
      }}
      onPointerLeave={() => onFocusCard?.(null)}
      onTouchStart={() => setWarm(true)}
      onFocus={() => {
        setWarm(true);
        onFocusCard?.(card.id);
      }}
      onBlur={() => onFocusCard?.(null)}
    >
      <div className="pp-card-media">
        <div
          ref={track}
          className="pp-car"
          aria-hidden
          onScroll={onScroll}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClickCapture={(e) => drag.current?.moved && e.preventDefault()}
        >
          {card.slides.map((s, i) => (
            <a key={s.shot} href={card.href} tabIndex={-1} className="pp-car-slide" draggable={false}>
              {loads(i) ? <Still set={s.set} alt="" sizes={pictureSizes} /> : <span className="pp-still pp-car-wait" style={s.set.placeholder ? { backgroundImage: `url("${s.set.placeholder}")` } : undefined} />}
            </a>
          ))}
          <a href={card.href} tabIndex={-1} className="pp-car-slide pp-spin" draggable={false}>
            <div ref={spinRef} className="pp-spin-frame">
              {loads(total - 2) ? (
                // eslint-disable-next-line @next/next/no-img-element -- a sprite strip, stepped with CSS
                <img src={card.spin} alt="" decoding="async" draggable={false} className="pp-spin-strip" />
              ) : null}
            </div>
          </a>
          <a href={card.href} tabIndex={-1} className="pp-car-slide" draggable={false}>
            <div className="pp-card-plan">{loads(planAt) ? <PlanView home={HOMES[card.id]} variant="card" title={card.planAlt} /> : null}</div>
          </a>
        </div>

        <div className="pp-card-tags">
          <span className="pp-pill pp-pill-glass" data-op={card.op}>
            {card.opLabel}
          </span>
          <span className="pp-pill pp-pill-glass">
            <I.tour aria-hidden size={13} />
            {text.tour3d}
          </span>
        </div>
        <span className="pp-demo pp-card-demo">{text.demo}</span>

        <button type="button" className="pp-save" aria-pressed={saved} aria-label={named(text.save)} onClick={toggle}>
          <I.save size={20} />
        </button>
        <span className="sr-only" aria-live="polite">
          {said}
        </span>

        <button type="button" tabIndex={-1} aria-hidden className="pp-car-arrow" data-dir="prev" disabled={at === 0} onClick={() => go(at - 1)}>
          <I.chevronLeft size={18} />
        </button>
        <button type="button" tabIndex={-1} aria-hidden className="pp-car-arrow" data-dir="next" disabled={at === total - 1} onClick={() => go(at + 1)}>
          <I.chevronRight size={18} />
        </button>
        <span className="pp-car-dots" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} data-on={i === at ? 'true' : undefined} data-kind={i === total - 2 ? 'model' : i === planAt ? 'plan' : undefined} />
          ))}
        </span>
      </div>
      <div className="pp-card-body">
        <p className="pp-card-price">
          <Tally value={card.priceValue} around={card.priceAround} locale={card.locale} className="pp-price" />
          {card.priceNote ? <span className="pp-card-note">{card.priceNote}</span> : null}
        </p>
        <h3 className="pp-card-title">
          <a href={card.href} className="pp-card-link" aria-label={text.open.replace('{name}', `${card.name}: ${card.title}`)}>
            {card.title}
          </a>
        </h3>
        <p className="pp-card-place">
          <I.pin aria-hidden size={14} />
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
