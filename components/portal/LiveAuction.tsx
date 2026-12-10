'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PADDLES, cycleMs, sessionAt } from '@/lib/homes/auctionClock';
import type { Auction } from '@/lib/homes/listings';
import { formatMoney } from '@/lib/homes/money';

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const fill = (s: string, values: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));

/**
 * The auction clock as a ring: what is left of the time, drawn by two half-discs that turn (`rotate`, nothing else),
 * with the time written inside. Terracotta when the end is near. Decorative drawing; the time inside is the text.
 */
export function ClockRing({ fraction, urgent, closed, label, children }: { fraction: number; urgent?: boolean; closed?: boolean; label: string; children: ReactNode }) {
  const a = Math.max(0, Math.min(1, fraction)) * 360;
  const style = { '--r1': `${Math.min(a, 180)}deg`, '--r2': `${Math.max(0, a - 180)}deg` } as CSSProperties;
  return (
    <span className="pp-ring" role="timer" aria-label={label} data-urgent={urgent ? 'true' : undefined} data-closed={closed ? 'true' : undefined} style={style}>
      <span aria-hidden className="pp-ring-disc">
        <span className="pp-ring-half pp-ring-r">
          <span />
        </span>
        <span className="pp-ring-half pp-ring-l">
          <span />
        </span>
      </span>
      <span className="pp-ring-face">{children}</span>
    </span>
  );
}

export interface LiveLotText {
  live: string;
  closed: string;
  current: string;
  base: string;
  opensIn: string;
  clock: string;
  /** «Postor {n}». */
  bidder: string;
  /** «hace {s} s». */
  ago: string;
  justNow: string;
  /** «La ganó {name} por {amount}.» */
  lost: string;
  noSale: string;
}

/**
 * A lot's live state, outside the room: the clock ring, the current bid that comes in from below when a new one is
 * placed and who placed it, from the shared simulated session (`lib/homes/auctionClock.ts`), so what it shows is what
 * the room shows on entering. It ticks once a second only while it is on screen and the tab is visible. Before the
 * page runs it shows the base price; with reduced motion the new bid just replaces the old one.
 */
export function LiveLot({ id, auction, locale, text, pill = false }: { id: string; auction: Auction; locale: string; text: LiveLotText; pill?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = false;
    let timer = 0;
    const sync = () => {
      window.clearInterval(timer);
      if (!seen || document.visibilityState !== 'visible') return;
      setNow(Date.now());
      timer = window.setInterval(() => setNow(Date.now()), 1000);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const money = (n: number) => formatMoney({ currency: auction.currency, amount: n }, locale);
  const s = now ? sessionAt(id, auction, now) : null;
  const top = s?.bids[s.bids.length - 1];
  const live = !s || s.phase === 'live';
  const left = s ? (live ? s.endAt - now : s.nextAt - now) : 0;
  const fraction = !s ? 1 : live ? left / (auction.seconds * 1000) : 1 - left / (cycleMs(auction) - auction.seconds * 1000);
  const name = (who: number) => fill(text.bidder, { n: PADDLES[who % PADDLES.length] });
  const ago = top ? Math.round((now - top.at) / 1000) : 0;

  return (
    <div ref={ref} className="pp-live" data-phase={live ? 'live' : 'closed'}>
      {pill ? (
        <span className="pp-lot-live">
          <span aria-hidden className={`pp-dot ${live ? 'pp-dot-live' : ''}`} />
          {live ? text.live : text.closed}
        </span>
      ) : null}
      <ClockRing fraction={fraction} urgent={live && !!s && left < auction.extendWithin * 1000} closed={!live} label={live ? text.clock : text.opensIn}>
        {s ? <time>{mmss(left)}</time> : null}
      </ClockRing>
      <span className="pp-live-figures">
        <span className="pp-live-label">{!s ? text.base : !live ? `${text.opensIn} ${mmss(left)}` : top ? text.current : text.base}</span>
        <span className="pp-live-amount">
          <span key={top?.at ?? 'base'} className="pp-live-in">
            {money(top ? top.amount : auction.base)}
          </span>
        </span>
        <span className="pp-live-who">
          {s && top ? (
            <span key={top.at} className="pp-live-in">
              {live
                ? `${name(top.who)} · ${ago < 3 ? text.justNow : fill(text.ago, { s: ago })}`
                : top.amount >= auction.reserve
                  ? fill(text.lost, { name: name(top.who), amount: money(top.amount) })
                  : text.noSale}
            </span>
          ) : (
            ' '
          )}
        </span>
      </span>
    </div>
  );
}
