import type { Home, Room } from '@/lib/homes/model';
import { innerSize, roomArea } from '@/lib/homes/model';
import type { HomeViewerText } from './HomeViewer';
import type { PlanLabel } from './PlanView';

/** A `getTranslations` function, narrowed to what these helpers use. */
type T = ((key: string, values?: Record<string, string | number>) => string) & { has?: (key: string) => boolean };

const NUM: Record<string, string> = { es: 'es-AR', en: 'en-US', pt: 'pt-BR' };

/** «18,4» / «18.4»: one decimal, in the page's language. */
export const decimal = (locale: string, n: number, digits = 1) =>
  new Intl.NumberFormat(NUM[locale] ?? 'es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

/** A room's name: its kind, «Dormitorio principal» for number 1, «Dormitorio 2» after it (`homes.kinds`, `homes.main`). */
export function roomName(t: T, room: Room): string {
  const kind = t(`kinds.${room.kind}`);
  if (room.n === 1) return t('main', { room: kind, roomLower: kind.toLowerCase() });
  if (room.n && room.n > 1) return t('numbered', { room: kind, n: room.n });
  return kind;
}

/** Each room's name, area and size, for the full plan (`homes.plan`). */
export function planLabels(t: T, home: Home, locale: string): Record<string, PlanLabel> {
  return Object.fromEntries(
    home.rooms.map((r) => {
      const [w, d] = innerSize(r);
      const big = !r.interior && w * d > 60;
      return [
        r.id,
        {
          name: roomName(t, r),
          area: big ? undefined : t('plan.area', { m: decimal(locale, roomArea(r)) }),
          size: big ? undefined : t('plan.size', { w: decimal(locale, w), d: decimal(locale, d) }),
        },
      ];
    }),
  );
}

/**
 * The viewer's texts for `home` from the `homes` namespace: the shared labels, each room's name and the home's details
 * (`homes.info.<home>.<id>`).
 */
export function viewerText(t: T, home: Home, homeName: string, locale: string): HomeViewerText {
  const v = (k: string, values?: Record<string, string | number>) => t(`viewer.${k}`, values);
  return {
    label: v('label', { home: homeName }),
    enter: v('enter'),
    loading: v('loading'),
    build: { label: v('build.label'), plan: v('build.plan'), walls: v('build.walls'), furniture: v('build.furniture'), light: v('build.light') },
    unsupported: v('unsupported'),
    lost: v('lost'),
    hint: v('hint'),
    hintKeys: v('hintKeys'),
    rooms: v('rooms'),
    left: v('left'),
    right: v('right'),
    zoomIn: v('zoomIn'),
    zoomOut: v('zoomOut'),
    auto: v('auto'),
    fullscreen: v('fullscreen'),
    exitFullscreen: v('exitFullscreen'),
    plan: v('plan'),
    close: v('close'),
    demoBadge: v('demoBadge'),
    coverNote: v('coverNote'),
    modes: { label: t('modes.label'), tour: t('modes.tour'), model: t('modes.model'), walk: t('modes.walk') },
    model: { enter: t('model.enter'), hint: t('model.hint'), reset: t('model.reset') },
    walk: Object.fromEntries(
      ['hint', 'planLabel', 'suggested', 'clear', 'play', 'pause', 'resume', 'restart', 'edit', 'step', 'eye', 'cut', 'empty', 'length', 'done'].map((k) => [
        k,
        k === 'length' ? t(`walk.${k}`, { m: '{m}' }) : t(`walk.${k}`),
      ]),
    ) as HomeViewerText['walk'],
    room: Object.fromEntries(
      home.rooms.map((r) => {
        const name = roomName(t, r);
        return [r.id, { name, goTo: v('goTo', { room: name }), arrived: v('arrived', { room: name }), canvas: v('canvas', { room: name }) }];
      }),
    ),
    info: Object.fromEntries(
      home.infos.map((p) => {
        const title = t(`info.${home.id}.${p.id}.title`);
        return [p.id, { title, text: t(`info.${home.id}.${p.id}.text`), open: v('open', { title }) }];
      }),
    ),
    planLabels: planLabels(t, home, locale),
  };
}
