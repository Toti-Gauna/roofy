'use client';

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface SegmentOption<V extends string> {
  value: V;
  label: ReactNode;
}

/**
 * One choice among a few (Comprar / Alquilar / Subastas, Lista / Mapa, Foto / Plano), lote P1.2: a radio group with
 * the arrows moving the choice (one Tab stop), and an indicator that slides to the chosen option. The indicator is a
 * layer over the whole track uncovered by `clip-path` (no width animated); until it is measured the chosen option paints
 * its own background, so nothing jumps without JavaScript. Styles: `.pp-segmented` in portal.css.
 */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
  size = 'md',
}: {
  options: SegmentOption<V>[];
  value: V;
  onChange: (value: V) => void;
  /** The group's accessible name. */
  label: string;
  className?: string;
  size?: 'md' | 'sm';
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<{ l: number; r: number } | null>(null);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-checked="true"]');
      if (!on) return;
      setEdge({ l: on.offsetLeft, r: el.clientWidth - on.offsetLeft - on.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);

  const move = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : step ? (i + step + options.length) % options.length : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(options[to].value);
    track.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[to]?.focus();
  };

  return (
    <div
      ref={track}
      role="radiogroup"
      aria-label={label}
      className={`pp-segmented ${className}`}
      data-size={size}
      data-ready={edge ? 'true' : undefined}
      style={edge ? ({ '--seg-l': `${edge.l}px`, '--seg-r': `${edge.r}px` } as React.CSSProperties) : undefined}
    >
      <span aria-hidden className="pp-segmented-thumb" />
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => move(e, i)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
