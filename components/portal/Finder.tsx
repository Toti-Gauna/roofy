'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { observeEnter } from '@/components/motion/observeEnter';
import { prefersReducedMotion } from '@/components/motion/useReducedMotion';
import { I } from './glyphs';
import { PACE, thinkMs, typeCps } from '@/components/demos/kit/pace';
import { MUSTS, fits, isEmpty, readWish, type Fit, type Must, type Wish, type Words } from '@/lib/homes/concierge';
import type { Listing, Operation, PropertyType } from '@/lib/homes/listings';
import type { CardData } from './data';
import { Still } from './Still';
import { Mark } from './icons';
import { WISH_EVENT, type WishEvent } from './PortalSearch';

export interface FinderText {
  name: string;
  status: string;
  /** While it «connects», the first time it comes into view. */
  connecting: string;
  seal: string;
  thinking: string;
  thinkingShort: string;
  skip: string;
  input: string;
  placeholder: string;
  send: string;
  restart: string;
  hello: string;
  askType: string;
  askRooms: string;
  askMust: string;
  any: string;
  done: string;
  nothing: string;
  /** «{n} o más». */
  roomsAtLeast: string;
  /** «Entendí: {list}.» */
  understood: string;
  notUnderstood: string;
  /** `one` and `other`, with `#`. */
  found: { one: string; other: string };
  closest: string;
  /** «Le falta: {list}». */
  missing: string;
  seeAll: string;
  open: string;
  and: string;
  what: { op: string; type: string; rooms: string };
  must: Record<Must, string>;
  mustChip: Record<Must, string>;
  wishOp: Record<Operation, string>;
  wishType: Record<PropertyType, string>;
  /** «{n} o más ambientes». */
  wishRooms: string;
  ops: Record<Operation, string>;
  types: Record<PropertyType, string>;
  words: Words;
  demo: string;
}

type Step = 'op' | 'type' | 'rooms' | 'must' | 'done';
interface Msg {
  id: string;
  from: 'bot' | 'me';
  text?: string;
  fits?: Fit[];
  /** When it starts (thinking first, then writing); `think` and `write` in ms. */
  start: number;
  think: number;
  write: number;
  skipped?: boolean;
}

const joinList = (items: string[], and: string) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')}${and}${items[items.length - 1]}`);

/**
 * «Contanos qué buscás»: a guided search with a fixed script. The visitor picks options (operation, type, rooms, what
 * cannot be missing) or writes a sentence, which is read with word lists (`lib/homes/concierge.ts`), never a model; the
 * answer lists the listings that fit and, if none fits everything, the closest ones with what each lacks. It thinks and
 * writes at the kit's pace (`components/demos/kit/pace.ts`): a tap on a message shows it whole; with reduced motion it
 * answers at once. Its seal says it is a scripted demo. Nothing is sent: it all runs in the browser.
 */
export function Finder({ listings, cards, text, examples }: { listings: Listing[]; cards: CardData[]; text: FinderText; examples: string[] }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 'hello', from: 'bot', text: text.hello, start: 0, think: 0, write: 0 }]);
  const [step, setStep] = useState<Step>('op');
  const [wish, setWish] = useState<Wish>({ must: [] });
  const [picked, setPicked] = useState<Must[]>([]);
  const [draft, setDraft] = useState('');
  const [now, setNow] = useState(0);
  const prevThink = useRef<number | null>(null);
  const seq = useRef(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const reduced = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  /** 'on' from the HTML; below the fold it waits, «connects» when it comes into view and then says hello. */
  const [link, setLink] = useState<'on' | 'wait' | 'linking'>('on');

  const byId = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c])), [cards]);
  const busyUntil = msgs.reduce((t, m) => (m.skipped ? t : Math.max(t, m.start + m.think + m.write)), 0);
  const busy = now < busyUntil;

  // A clock while something is thinking or being written.
  useEffect(() => {
    if (!busy) return;
    let raf = 0;
    const tick = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [busy]);

  // Keep the newest message in view, inside the panel (never the page).
  useEffect(() => {
    const b = bodyRef.current;
    if (b) b.scrollTop = b.scrollHeight;
  }, [msgs, now, step]);

  /** Adds the visitor's line and the bot's answer (one or more messages, one after the other). */
  const say = useCallback(
    (mine: string | null, answers: { text?: string; fits?: Fit[] }[]) => {
      reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const t0 = performance.now();
      const out: Msg[] = [];
      if (mine) out.push({ id: `me-${++seq.current}`, from: 'me', text: mine, start: t0, think: 0, write: 0 });
      let at = t0;
      answers.forEach((a, i) => {
        const id = `bot-${++seq.current}`;
        const len = a.text?.length ?? 80;
        let think = 0;
        let write = 0;
        if (!reduced.current) {
          think = i === 0 ? thinkMs(id, len, prevThink.current) : PACE.noteMs;
          if (i === 0) prevThink.current = think;
          write = a.text ? Math.round((a.text.length / typeCps(id)) * 1000) : PACE.revealMs;
        }
        out.push({ id, from: 'bot', text: a.text, fits: a.fits, start: at, think, write });
        at += think + write;
      });
      setMsgs((m) => [...m, ...out]);
      setNow(t0);
    },
    [],
  );

  // The first time it comes into view: the status «connects», the avatar arrives and the hello is thought and written.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;
    if (root.getBoundingClientRect().top < window.innerHeight * 0.85) return;
    let timer = 0;
    setLink('wait');
    setMsgs([]);
    const stop = observeEnter(root, 'top 75%', () => {
      setLink('linking');
      timer = window.setTimeout(() => {
        setLink('on');
        say(null, [{ text: text.hello }]);
      }, 700);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
    // Once, on mount: the hello's text does not change while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = (w: Wish, lead?: string) => {
    const all = fits(listings, w);
    const full = all.filter((f) => f.missing.length === 0);
    const list = full.length ? full.slice(0, 3) : all.slice(0, 2);
    const head = full.length ? (full.length === 1 ? text.found.one : text.found.other).replace('#', String(full.length)) : text.closest;
    return [...(lead ? [{ text: lead }] : []), { text: head }, { fits: list }];
  };

  const understood = (w: Wish) => {
    const parts: string[] = [];
    if (w.op) parts.push(text.wishOp[w.op]);
    if (w.type) parts.push(text.wishType[w.type]);
    if (w.rooms) parts.push(text.wishRooms.replace('{n}', String(w.rooms)));
    for (const m of w.must) parts.push(text.must[m]);
    return text.understood.replace('{list}', joinList(parts, text.and));
  };

  const pickOp = (op: Operation | null, label: string) => {
    setWish((w) => ({ ...w, op: op ?? undefined }));
    say(label, [{ text: text.askType }]);
    setStep('type');
  };
  const pickType = (type: PropertyType | null, label: string) => {
    setWish((w) => ({ ...w, type: type ?? undefined }));
    say(label, [{ text: text.askRooms }]);
    setStep('rooms');
  };
  const pickRooms = (rooms: number, label: string) => {
    setWish((w) => ({ ...w, rooms: rooms || undefined }));
    say(label, [{ text: text.askMust }]);
    setPicked([]);
    setStep('must');
  };
  const finishMust = () => {
    const w = { ...wish, must: picked };
    setWish(w);
    say(picked.length ? joinList(picked.map((m) => text.mustChip[m]), text.and) : text.nothing, answer(w));
    setStep('done');
  };

  const submitText = (sentence: string) => {
    const s = sentence.trim();
    if (!s || busy) return;
    setDraft('');
    const w = readWish(s, text.words);
    if (isEmpty(w)) {
      say(s, [{ text: text.notUnderstood }, { text: text.hello }]);
      setWish({ must: [] });
      setStep('op');
      return;
    }
    setWish(w);
    say(s, answer(w, understood(w)));
    setStep('done');
  };

  const restart = () => {
    setWish({ must: [] });
    setPicked([]);
    say(null, [{ text: text.hello }]);
    setStep('op');
  };

  const seeAll = () => {
    const detail: WishEvent = { op: wish.op, type: wish.type, rooms: wish.rooms, must: wish.must };
    window.dispatchEvent(new CustomEvent(WISH_EVENT, { detail }));
  };

  const skip = (id: string) => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, skipped: true } : x)));
  const lastFits = [...msgs].reverse().find((m) => m.fits)?.fits;
  const anyFull = !!lastFits?.some((f) => f.missing.length === 0);

  type Chip = { key: string; label: string; value: string | number | null };
  const any: Chip = { key: 'any', label: text.any, value: null };
  const chips: Chip[] | null = busy || link !== 'on'
    ? null
    : step === 'op'
      ? [...(['venta', 'alquiler', 'subasta'] as const).map((op) => ({ key: op, label: text.ops[op], value: op })), any]
      : step === 'type'
        ? [...(['casa', 'departamento', 'ph'] as const).map((ty) => ({ key: ty, label: text.types[ty], value: ty })), any]
        : step === 'rooms'
          ? [...[2, 3, 4].map((n) => ({ key: String(n), label: text.roomsAtLeast.replace('{n}', String(n)), value: n })), any]
          : null;
  const choose = (c: Chip) => {
    if (step === 'op') pickOp(c.value as Operation | null, c.label);
    else if (step === 'type') pickType(c.value as PropertyType | null, c.label);
    else if (step === 'rooms') pickRooms((c.value as number | null) ?? 0, c.label);
  };

  return (
    <div ref={rootRef} className="pp-chat" data-link={link === 'on' ? undefined : link}>
      <div className="pp-chat-head">
        <span className="pp-chat-avatar">
          <Mark />
        </span>
        <div>
          <p className="pp-chat-name">{text.name}</p>
          <p className="pp-chat-status">
            <span aria-hidden className="pp-dot" />
            {link === 'on' ? text.status : text.connecting}
          </p>
        </div>
        <span className="pp-seal">{text.seal}</span>
      </div>

      <div ref={bodyRef} className="pp-chat-body" role="log" aria-live="polite">
        {msgs.map((m) => {
          if (m.from === 'me')
            return (
              <p key={m.id} className="pp-msg pp-msg-me">
                {m.text}
              </p>
            );
          const elapsed = now - m.start;
          if (!m.skipped && elapsed < 0) return null;
          if (!m.skipped && elapsed < m.think)
            return (
              <p key={m.id} className="pp-msg pp-msg-bot pp-thinking" role="status">
                <span aria-hidden className="pp-think-orb" />
                {text.thinking}
              </p>
            );
          const written = m.skipped || m.write === 0 ? 1 : Math.min(1, (elapsed - m.think) / m.write);
          if (m.fits)
            return (
              <ul key={m.id} className="pp-msg-fits" style={{ opacity: written, transform: `translateY(${(1 - written) * 8}px)` }}>
                {m.fits.map((f) => {
                  const c = byId[f.listing.id];
                  const lacks = f.missing.map((k) => (k === 'op' || k === 'type' || k === 'rooms' ? text.what[k] : text.must[k as Must]));
                  return (
                    <li key={f.listing.id} className="pp-fit">
                      <Still set={c.photo} alt="" sizes="104px" />
                      <div>
                        <p className="pp-fit-price">
                          {c.price}
                          {c.priceNote ? <span> {c.priceNote}</span> : null}
                        </p>
                        <p className="pp-fit-title">{c.title}</p>
                        <p className="pp-fit-place">
                          <I.pin aria-hidden size={13} />
                          {c.place}
                        </p>
                        {lacks.length ? (
                          <p className="pp-fit-miss">{text.missing.replace('{list}', joinList(lacks, text.and))}</p>
                        ) : (
                          <p className="pp-fit-ok">
                            <I.check aria-hidden size={13} />
                            {joinList(
                              f.ok.map((k) => (k === 'op' && wish.op ? text.wishOp[wish.op] : k === 'type' && wish.type ? text.wishType[wish.type] : k === 'rooms' && wish.rooms ? text.wishRooms.replace('{n}', String(wish.rooms)) : text.must[k as Must] ?? k)),
                              text.and,
                            )}
                          </p>
                        )}
                        <a href={c.href} className="pp-fit-link">
                          {text.open}
                          <I.arrowUpRight aria-hidden size={14} />
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            );
          const full = m.text ?? '';
          const chars = written >= 1 ? full.length : Math.floor(full.length * written);
          return written >= 1 ? (
            <p key={m.id} className="pp-msg pp-msg-bot">
              {full}
            </p>
          ) : (
            <button key={m.id} type="button" className="pp-msg pp-msg-bot pp-writing" onClick={() => skip(m.id)} aria-label={text.skip}>
              <span aria-hidden>{full.slice(0, chars)}</span>
              <span aria-hidden className="pp-caret" />
            </button>
          );
        })}
      </div>

      <div className="pp-chat-actions">
        {chips ? (
          <div className="pp-chips">
            {chips.map((c) => (
              <button key={c.key} type="button" className="pp-chip" onClick={() => choose(c)}>
                {c.label}
              </button>
            ))}
          </div>
        ) : null}
        {!busy && step === 'must' ? (
          <div className="pp-chips">
            {MUSTS.map((m) => (
              <button
                key={m}
                type="button"
                className="pp-chip"
                aria-pressed={picked.includes(m)}
                onClick={() => setPicked((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]))}
              >
                {picked.includes(m) ? <I.check aria-hidden size={14} /> : null}
                {text.mustChip[m]}
              </button>
            ))}
            <button type="button" className="pp-chip pp-chip-solid" onClick={finishMust}>
              {picked.length ? text.done : text.nothing}
            </button>
          </div>
        ) : null}
        {!busy && step === 'done' ? (
          <div className="pp-chips">
            {anyFull ? (
              <button type="button" className="pp-chip pp-chip-solid" onClick={seeAll}>
                {text.seeAll}
              </button>
            ) : null}
            <button type="button" className="pp-chip" onClick={restart}>
              <I.reset aria-hidden size={14} />
              {text.restart}
            </button>
          </div>
        ) : null}
        {step === 'op' && !busy && msgs.length === 1 ? (
          <div className="pp-chips pp-chips-examples">
            {examples.map((e) => (
              <button key={e} type="button" className="pp-chip pp-chip-quiet" onClick={() => submitText(e)}>
                «{e}»
              </button>
            ))}
          </div>
        ) : null}
        <form
          className="pp-chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            submitText(draft);
          }}
        >
          <label className="sr-only" htmlFor="pp-chat-text">
            {text.input}
          </label>
          <input id="pp-chat-text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={text.placeholder} autoComplete="off" maxLength={160} />
          <button type="submit" className="pp-chat-send" disabled={!draft.trim() || busy} aria-label={text.send}>
            <I.send aria-hidden size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
