import { alamos } from './houses/alamos';
import { aurora } from './houses/aurora';
import { limonero } from './houses/limonero';
import { mirador } from './houses/mirador';
import type { Home } from './model';

export const HOMES: Record<string, Home> = { aurora, mirador, limonero, alamos };

export const homeById = (id: string): Home => {
  const h = HOMES[id];
  if (!h) throw new Error(`No home ${id}`);
  return h;
};
