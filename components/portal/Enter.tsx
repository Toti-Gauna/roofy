'use client';

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type ElementType, type ReactNode } from 'react';
import { observeEnter } from '@/components/motion/observeEnter';
import { prefersReducedMotion } from '@/components/motion/useReducedMotion';

/** Items that enter one after the other; after this many they come in together (docs/portal-arte.md §3). */
const MAX_STAGGER = 8;
/** The longest entrance (--pp-t-scene) plus the last item's delay, then the section is left alone. */
const SETTLE_MS = 900 + 50 * MAX_STAGGER + 100;

/**
 * The portal's section entrance: the first time the section reaches the reading line, each `[data-pp-item]` inside
 * plays its entrance (`rise`, `open`, `draw` or `drop`, styled in portal.css with the motion tokens), one after the
 * other by `--pp-stagger`. Once, never again.
 *
 * Everything is visible without JavaScript and with reduced motion; a section already on screen when it mounts (a
 * reload halfway down, a link to an anchor) stays as it is instead of hiding and playing again.
 */
export function useSectionEntry(ref: React.RefObject<HTMLElement | null>, start = 'top 80%') {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    root.setAttribute('data-pp-scope', '');
    const box = root.getBoundingClientRect();
    if (box.top < window.innerHeight * 0.8 && box.bottom > 0) return;
    // A section inside another (the map in the results) plays its own items.
    const items = [...root.querySelectorAll<HTMLElement>('[data-pp-item]')].filter((el) => el.parentElement?.closest('[data-pp-scope]') === root);
    if (!items.length) return;
    items.forEach((el, i) => el.style.setProperty('--pp-i', String(Math.min(i, MAX_STAGGER))));
    root.setAttribute('data-pp-enter', 'wait');
    let timer = 0;
    const done = () => {
      root.removeAttribute('data-pp-enter');
      items.forEach((el) => el.style.removeProperty('--pp-i'));
    };
    const stop = observeEnter(root, start, () => {
      root.setAttribute('data-pp-enter', 'in');
      timer = window.setTimeout(done, SETTLE_MS);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
      done();
    };
  }, [ref, start]);
}

/** `useSectionEntry` as a wrapper, for server components: `<Enter as="section" …>` with `data-pp-item` inside. */
export function Enter<T extends ElementType = 'div'>({
  as,
  start,
  children,
  ...rest
}: { as?: T; start?: string; children: ReactNode } & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children'>) {
  const Tag = (as ?? 'div') as ElementType;
  const ref = useRef<HTMLElement>(null);
  useSectionEntry(ref, start);
  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  );
}
