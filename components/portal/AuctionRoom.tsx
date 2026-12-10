'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { I } from './glyphs';
import type { Auction } from '@/lib/homes/listings';
import { formatMoney } from '@/lib/homes/money';
import { PADDLES, sessionAt } from '@/lib/homes/auctionClock';
import { ClockRing, LiveLot, mmss } from './LiveAuction';

export interface AuctionText {
  title: string;
  lead: string;
  simNote: string;
  enter: string;
  base: string;
  current: string;
  minNext: string;
  /** «Ofertar {amount}». */
  bid: string;
  timeLeft: string;
  /** «… se sumaron {s} segundos». */
  extended: string;
  leading: string;
  /** «Te superó {name}». */
  outbid: string;
  you: string;
  /** «Postor {n}». */
  bidder: string;
  reserveMet: string;
  reserveNot: string;
  /** «{n} personas en la sala». */
  watchers: string;
  history: string;
  noBids: string;
  /** «Oferta de {amount} registrada (simulación)». */
  sent: string;
  /** «{name} ofertó {amount}». */
  newBid: string;
  wonTitle: string;
  /** «… por {amount} …». */
  won: string;
  lostTitle: string;
  /** «La ganó {name} por {amount}». */
  lost: string;
  noSaleTitle: string;
  noSale: string;
  again: string;
  /** «hace {s} s». */
  ago: string;
  justNow: string;
  demoBadge: string;
  /** The live lot before entering (LiveLot): «Sala abierta · simulación», «Sala cerrada · …», «Abre en», the clock's name. */
  live: string;
  closed: string;
  opensIn: string;
  clock: string;
  rules: { label: string; increment: string; extend: string; reserve: string };
}

interface Bid {
  who: number; // −1 is the visitor
  amount: number;
  at: number;
}

type Phase = 'idle' | 'live' | 'ended';

/** Joining the running session only makes sense with this much time left; otherwise the room opens a fresh one. */
const JOIN_MIN_MS = 10_000;

const fill = (s: string, values: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * A live auction room, simulated in the browser (`/<locale>/propiedades/<id>/` of an auction listing). Nothing starts by
 * itself: «Entrar a la sala» opens it with two opening bids from fictitious bidders and the clock running. The bidders
 * (paddles from `PADDLES`) bid at random intervals, each up to a ceiling of its own; they answer faster near the end and
 * when the visitor leads. A bid in the last `extendWithin` seconds puts the clock back to it (no sniping). Under the
 * reserve price the auction ends without a sale. The visitor's bids go nowhere: the room says so, and it is labelled «Demo».
 */
export function AuctionRoom({ id, auction, locale, text }: { id: string; auction: Auction; locale: string; text: AuctionText }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [bids, setBids] = useState<Bid[]>([]);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const [notice, setNotice] = useState('');
  const [extendedAt, setExtendedAt] = useState(0);
  const ceilings = useRef<number[]>([]);
  const botTimer = useRef<number | null>(null);
  const live = useRef({ bids: [] as Bid[], endAt: 0, phase: 'idle' as Phase });
  /** The latest `scheduleBot`, so each bidder's timeout can schedule the next one. */
  const nextBot = useRef<() => void>(() => {});

  const money = useCallback((n: number) => formatMoney({ currency: auction.currency, amount: n }, locale), [auction.currency, locale]);
  const name = useCallback((who: number) => (who < 0 ? text.you : fill(text.bidder, { n: PADDLES[who % PADDLES.length] })), [text.you, text.bidder]);
  const current = bids.length ? bids[bids.length - 1] : null;
  const nextAmount = (from: Bid | null) => (from ? from.amount + auction.increment : auction.base);

  const place = useCallback(
    (who: number, amount: number) => {
      const t = Date.now();
      const l = live.current;
      if (l.phase !== 'live' || t >= l.endAt) return false;
      const top = l.bids[l.bids.length - 1];
      if (top && (amount < top.amount + auction.increment || top.who === who)) return false;
      if (!top && amount < auction.base) return false;
      const bid = { who, amount, at: t };
      l.bids = [...l.bids, bid];
      setBids(l.bids);
      if (l.endAt - t < auction.extendWithin * 1000) {
        l.endAt = t + auction.extendWithin * 1000;
        setEndAt(l.endAt);
        setExtendedAt(t);
      }
      setNotice(who < 0 ? fill(text.sent, { amount: money(amount) }) : fill(text.newBid, { name: name(who), amount: money(amount) }));
      return true;
    },
    [auction.base, auction.increment, auction.extendWithin, money, name, text.sent, text.newBid],
  );

  // ---- The fictitious bidders. ----
  const scheduleBot = useCallback(() => {
    if (botTimer.current) window.clearTimeout(botTimer.current);
    const l = live.current;
    if (l.phase !== 'live') return;
    const left = l.endAt - Date.now();
    const top = l.bids[l.bids.length - 1];
    const visitorLeads = top?.who === -1;
    const delay = left < 40000 ? rand(2000, 6500) : visitorLeads ? rand(3000, 8000) : rand(4500, 12000);
    botTimer.current = window.setTimeout(() => {
      const l2 = live.current;
      if (l2.phase !== 'live') return;
      const top2 = l2.bids[l2.bids.length - 1];
      const need = top2 ? top2.amount + auction.increment : auction.base;
      const able = ceilings.current.map((c, i) => ({ c, i })).filter(({ c, i }) => c >= need && top2?.who !== i);
      if (able.length) {
        const { i, c } = able[Math.floor(Math.random() * able.length)];
        // Now and then a bidder jumps two increments, if it can.
        const jump = Math.random() < 0.18 && c >= need + auction.increment ? auction.increment : 0;
        place(i, need + jump);
      }
      nextBot.current();
    }, delay);
  }, [auction.base, auction.increment, place]);
  useEffect(() => {
    nextBot.current = scheduleBot;
  }, [scheduleBot]);

  const enter = () => {
    const t = Date.now();
    // The session the band and the auctions page are showing, if there is time left to bid in it.
    const running = sessionAt(id, auction, t);
    const join = running.phase === 'live' && running.endAt - t > JOIN_MIN_MS && running.bids.length > 0;
    ceilings.current = join
      ? running.ceilings
      : Array.from({ length: auction.bidders }, () => Math.round((auction.base * rand(auction.ceiling[0], auction.ceiling[1])) / auction.increment) * auction.increment);
    const opening: Bid[] = join
      ? running.bids
      : [
          { who: 0, amount: auction.base, at: t - 41000 },
          { who: 1, amount: auction.base + auction.increment, at: t - 14000 },
        ];
    live.current = { bids: opening, endAt: join ? running.endAt : t + auction.seconds * 1000, phase: 'live' };
    setBids(opening);
    setEndAt(live.current.endAt);
    setNow(t);
    setNotice('');
    setExtendedAt(0);
    setPhase('live');
    scheduleBot();
  };

  // ---- The clock. ----
  useEffect(() => {
    if (phase !== 'live') return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= live.current.endAt) {
        live.current.phase = 'ended';
        setPhase('ended');
        if (botTimer.current) window.clearTimeout(botTimer.current);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [phase]);
  useEffect(
    () => () => {
      if (botTimer.current) window.clearTimeout(botTimer.current);
    },
    [],
  );

  const userBid = (amount: number) => {
    if (place(-1, amount)) scheduleBot();
  };

  const left = endAt - now;
  const reserveMet = !!current && current.amount >= auction.reserve;
  const visitorLeads = current?.who === -1;
  // The button that placed the bid says so for a moment (the «done» state of the portal's buttons).
  const justBid = visitorLeads && !!current && now - current.at < 1400;
  const next = nextAmount(current);
  const recentlyExtended = extendedAt > 0 && now - extendedAt < 4000;
  const watchers = auction.bidders * 4 + 7;

  const rules = (
    <ul aria-label={text.rules.label} className="auc-rules">
      <li>{fill(text.rules.increment, { amount: money(auction.increment) })}</li>
      <li>{fill(text.rules.extend, { s: auction.extendWithin })}</li>
      <li>{text.rules.reserve}</li>
    </ul>
  );

  if (phase === 'idle') {
    return (
      <div className="auc" data-phase="idle">
        <div className="auc-head">
          <p className="auc-title">
            <I.gavel aria-hidden size={18} />
            {text.title}
          </p>
          <span className="pp-demo">{text.demoBadge}</span>
        </div>
        <p className="auc-lead">{text.lead}</p>
        <div className="auc-live">
          <LiveLot id={id} auction={auction} locale={locale} text={text} />
        </div>
        {rules}
        <button type="button" className="pp-btn pp-btn-solid auc-enter" onClick={enter}>
          {text.enter}
        </button>
        <p className="auc-note">{text.simNote}</p>
      </div>
    );
  }

  const winner = current && reserveMet ? current : null;

  return (
    <div className="auc" data-phase={phase}>
      <div className="auc-head">
        <p className="auc-title">
          <I.gavel aria-hidden size={18} />
          {text.title}
        </p>
        <span className="pp-demo">{text.demoBadge}</span>
      </div>

      {phase === 'ended' ? (
        <div className="auc-result" role="status">
          <p className="auc-result-title">{winner ? (winner.who < 0 ? text.wonTitle : text.lostTitle) : text.noSaleTitle}</p>
          <p className="auc-result-text">
            {winner
              ? winner.who < 0
                ? fill(text.won, { amount: money(winner.amount) })
                : fill(text.lost, { name: name(winner.who), amount: money(winner.amount) })
              : text.noSale}
          </p>
          <button type="button" className="pp-btn pp-btn-line pp-btn-sm" onClick={enter}>
            <I.reset aria-hidden size={16} />
            {text.again}
          </button>
        </div>
      ) : (
        <>
          <dl className="auc-figures">
            <div>
              <dt>{text.current}</dt>
              <dd className="readout auc-current" key={current?.at}>
                {current ? money(current.amount) : money(auction.base)}
              </dd>
            </div>
            <div>
              <dt>
                <I.clock aria-hidden size={14} /> {text.timeLeft}
              </dt>
              <dd className="readout auc-clock" data-urgent={left < auction.extendWithin * 1000 ? 'true' : undefined}>
                <ClockRing fraction={left / (auction.seconds * 1000)} urgent={left < auction.extendWithin * 1000} label={text.timeLeft}>
                  <time>{mmss(left)}</time>
                </ClockRing>
              </dd>
            </div>
          </dl>
          <p className="auc-status">
            <span data-on={visitorLeads ? 'true' : undefined}>{visitorLeads ? text.leading : bids.some((b) => b.who < 0) && current ? fill(text.outbid, { name: name(current.who) }) : null}</span>
            <span className="auc-reserve" data-met={reserveMet ? 'true' : undefined}>
              {reserveMet ? text.reserveMet : text.reserveNot}
            </span>
            <span className="auc-watchers">
              <I.people aria-hidden size={14} /> {fill(text.watchers, { n: watchers })}
            </span>
          </p>
          {recentlyExtended ? <p className="auc-extended">{fill(text.extended, { s: auction.extendWithin })}</p> : null}
          <div className="auc-actions">
            <button type="button" className="pp-btn pp-btn-solid" disabled={visitorLeads} data-state={justBid ? 'done' : undefined} onClick={() => userBid(next)}>
              {justBid ? <I.check aria-hidden size={18} /> : null}
              {fill(text.bid, { amount: money(next) })}
            </button>
            <button type="button" className="pp-btn pp-btn-line pp-btn-sm" disabled={visitorLeads} onClick={() => userBid(next + auction.increment)}>
              {fill(text.bid, { amount: money(next + auction.increment) })}
            </button>
          </div>
        </>
      )}

      <div className="auc-history">
        <p className="label">{text.history}</p>
        {bids.length ? (
          <ol>
            {[...bids]
              .reverse()
              .slice(0, 8)
              .map((b) => {
                const s = Math.max(0, Math.round(((phase === 'ended' ? endAt : now) - b.at) / 1000));
                return (
                  <li key={b.at} data-you={b.who < 0 ? 'true' : undefined}>
                    <span>{name(b.who)}</span>
                    <span className="readout">{money(b.amount)}</span>
                    <span className="auc-ago">{s < 3 ? text.justNow : fill(text.ago, { s })}</span>
                  </li>
                );
              })}
          </ol>
        ) : (
          <p className="auc-note">{text.noBids}</p>
        )}
      </div>
      {rules}
      <p className="auc-note">{text.simNote}</p>
      <p className="sr-only" aria-live="polite">
        {notice}
      </p>
    </div>
  );
}
