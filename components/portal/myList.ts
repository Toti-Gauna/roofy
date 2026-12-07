'use client';

import { useSyncExternalStore } from 'react';

/**
 * «Mi lista» (decision 3 of docs/plan-portal-premium.md): the listings the visitor saved, kept only in this browser
 * (`localStorage`), never sent anywhere, with «Borrar mi lista». Every card and the results read the same store, and
 * another tab of the portal follows along (the `storage` event).
 */
const KEY = 'pp:mi-lista';
const EVENT = 'pp:mi-lista';
const NONE: string[] = [];

let cache: { raw: string | null; ids: string[] } = { raw: null, ids: NONE };

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return NONE;
  }
  if (raw === cache.raw) return cache.ids;
  let ids: string[] = NONE;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x));
  } catch {
    ids = NONE;
  }
  cache = { raw, ids };
  return ids;
}

function write(ids: string[]) {
  try {
    if (ids.length) window.localStorage.setItem(KEY, JSON.stringify(ids));
    else window.localStorage.removeItem(KEY);
  } catch {
    // Private mode or storage full: the list just does not stick.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function useMyList() {
  const ids = useSyncExternalStore(subscribe, read, () => NONE);
  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) => write(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]),
    clear: () => write([]),
    restore: (saved: string[]) => write(saved),
  };
}
