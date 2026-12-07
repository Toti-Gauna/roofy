'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { I } from './glyphs';

export interface ListOption<V extends string | number> {
  value: V;
  label: string;
}

/** Below this width the list opens as a sheet from the bottom of the screen. */
const SHEET_QUERY = '(max-width: 639.98px)';
const TYPEAHEAD_MS = 600;

/**
 * The portal's own select (lote P1.2), in place of the native one: a button that opens a list of options.
 *
 * - Keyboard as a native select: arrows, Home / End, Enter or Space to choose, Escape or Tab to close, and the
 *   first letters jump to an option.
 * - Screen readers hear a button (`aria-haspopup="listbox"`, `aria-expanded`) named by its label and its value, then a
 *   listbox with the active option (`aria-activedescendant`).
 * - On a desktop the list drops under the button; on a phone it is a sheet from the bottom, with the label as its title,
 *   rows of 52 px and the page held still behind it.
 * - Opening moves only `opacity` and `transform`; with reduced motion it simply appears.
 */
export function Listbox<V extends string | number>({
  label,
  value,
  options,
  onChange,
  className = '',
  inline = false,
}: {
  label: string;
  value: V;
  options: ListOption<V>[];
  onChange: (value: V) => void;
  className?: string;
  /** Label to the left (the results' «Ordenar»), not above. */
  inline?: boolean;
}) {
  const id = useId();
  const labelId = `${id}-label`;
  const buttonId = `${id}-button`;
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-o${i}`;
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const [active, setActive] = useState(0);
  const typed = useRef({ text: '', at: 0 });
  const chosen = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  const show = useCallback(
    (at = chosen) => {
      setSheet(window.matchMedia(SHEET_QUERY).matches);
      setHost(root.current?.closest('.pp') ?? document.body);
      setActive(at);
      setOpen(true);
    },
    [chosen],
  );
  const close = useCallback((focus = true) => {
    setOpen(false);
    if (focus) button.current?.focus();
  }, []);
  const pick = (i: number) => {
    onChange(options[i].value);
    close();
  };

  // Focus the list when it opens; keep the active option in view.
  useEffect(() => {
    if (open) list.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
    // optionId is stable for this instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  // A click outside closes it; the sheet holds the page still.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (root.current?.contains(t) || list.current?.parentElement?.contains(t)) return;
      close(false);
    };
    document.addEventListener('pointerdown', away);
    const html = document.documentElement;
    const before = html.style.overflow;
    if (sheet) html.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('pointerdown', away);
      html.style.overflow = before;
    };
  }, [open, sheet, close]);

  const jumpTo = (key: string) => {
    const now = performance.now();
    const t = typed.current;
    t.text = now - t.at < TYPEAHEAD_MS ? t.text + key.toLowerCase() : key.toLowerCase();
    t.at = now;
    const from = t.text.length === 1 ? active + 1 : active;
    for (let k = 0; k < options.length; k++) {
      const i = (from + k) % options.length;
      if (options[i].label.toLowerCase().startsWith(t.text)) return i;
    }
    return -1;
  };

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      show(chosen);
    } else if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const i = jumpTo(e.key);
      if (i >= 0) onChange(options[i].value);
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    const go = (i: number) => {
      e.preventDefault();
      setActive(Math.min(last, Math.max(0, i)));
    };
    switch (e.key) {
      case 'ArrowDown':
        return go(active + 1);
      case 'ArrowUp':
        return go(active - 1);
      case 'Home':
      case 'PageUp':
        return go(0);
      case 'End':
      case 'PageDown':
        return go(last);
      case 'Enter':
      case ' ':
        e.preventDefault();
        return pick(active);
      case 'Escape':
        e.preventDefault();
        return close();
      case 'Tab':
        return close(false);
      default:
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          const i = jumpTo(e.key);
          if (i >= 0) go(i);
        }
    }
  };

  const popup = open ? (
    <div className="pp-lb-layer" data-sheet={sheet ? 'true' : undefined}>
      {sheet ? <div className="pp-lb-backdrop" aria-hidden onClick={() => close()} /> : null}
      <div className="pp-lb-pop">
        {sheet ? (
          <p className="pp-lb-title" aria-hidden>
            {label}
          </p>
        ) : null}
        <ul
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={labelId}
          aria-activedescendant={optionId(active)}
          onKeyDown={onListKey}
          className="pp-lb-list"
        >
          {options.map((o, i) => (
            <li
              key={String(o.value)}
              id={optionId(i)}
              role="option"
              aria-selected={i === chosen}
              data-active={i === active ? 'true' : undefined}
              onPointerMove={() => setActive(i)}
              onClick={() => pick(i)}
            >
              <span>{o.label}</span>
              {i === chosen ? <I.check size={18} /> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  ) : null;

  return (
    <div ref={root} className={`pp-field pp-lb ${inline ? 'pp-field-inline' : ''} ${className}`} data-open={open ? 'true' : undefined}>
      <span id={labelId}>{label}</span>
      <div className="pp-lb-anchor">
        <button
          ref={button}
          id={buttonId}
          type="button"
          className="pp-lb-button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={`${labelId} ${buttonId}`}
          onClick={() => (open ? close() : show())}
          onKeyDown={onButtonKey}
        >
          <span className="pp-lb-value">{options[chosen]?.label}</span>
          <I.chevronDown size={18} className="pp-lb-chevron" />
        </button>
        {popup && !sheet ? popup : null}
      </div>
      {/* The sheet goes to the portal's root, so no moving parent (an entrance, the search box) traps its fixed position. */}
      {popup && sheet && host ? createPortal(popup, host) : null}
    </div>
  );
}
