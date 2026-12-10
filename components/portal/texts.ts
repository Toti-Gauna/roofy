import { getTranslations } from 'next-intl/server';
import type { LiveLotText } from './LiveAuction';
import { MUSTS, type Must, type Words } from '@/lib/homes/concierge';
import type { Operation, PropertyType } from '@/lib/homes/listings';
import type { AuctionText } from './AuctionRoom';
import type { FinderText } from './Finder';
import type { FooterText, HeaderText } from './PortalChrome';
import type { SearchText } from './PortalSearch';

const OPS: Operation[] = ['venta', 'alquiler', 'subasta'];
const TYPES: PropertyType[] = ['casa', 'departamento', 'ph'];
const rec = <K extends string>(keys: readonly K[], f: (k: K) => string) => Object.fromEntries(keys.map((k) => [k, f(k)])) as Record<K, string>;

/** Everything the portal's pages need from `messages/*.json`, read once per page. */
export async function portalTexts(locale: string) {
  const t = await getTranslations({ locale, namespace: 'portal' });
  const tl = await getTranslations({ locale, namespace: 'languages' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tk = await getTranslations({ locale, namespace: 'demoKit' });

  const header: HeaderText = {
    brand: t('brand'),
    brandSub: t('brandSub'),
    home: t('header.home'),
    nav: t('header.nav'),
    buy: t('header.buy'),
    rent: t('header.rent'),
    auctions: t('header.auctions'),
    finder: t('header.finder'),
    agencies: t('header.agencies'),
    toSite: t('header.toSite'),
    demo: t('demoBadge'),
    languageLabel: tl('label'),
    languages: { es: tl('es'), en: tl('en'), pt: tl('pt') },
  };

  const footer: FooterText = {
    brand: t('brand'),
    brandSub: t('brandSub'),
    tagline: t('footer.tagline'),
    search: t('footer.search'),
    buy: t('header.buy'),
    rent: t('header.rent'),
    auctions: t('header.auctions'),
    finder: t('header.finder'),
    eclipse: t('footer.eclipse'),
    site: t('footer.site'),
    tour: t('footer.tour'),
    demo: t('footer.demo'),
    back: th('back'),
    legal: t('footer.legal'),
  };

  const ops = rec(OPS, (o) => t(`op.${o}`));
  const types = rec(TYPES, (x) => t(`type.${x}`));
  const mustChip = rec(MUSTS, (m) => t(`finder.mustChip.${m}`));

  const search = (): SearchText => ({
    hero: {
      search: t('hero.search'),
      tabs: t('hero.tabs'),
      buy: t('hero.buy'),
      rent: t('hero.rent'),
      auctions: t('hero.auctions'),
      type: t('hero.type'),
      anyType: t('hero.anyType'),
      rooms: t('hero.rooms'),
      anyRooms: t('hero.anyRooms'),
      roomsMin: t('hero.roomsMin', { n: '{n}' }),
      barrio: t('hero.barrio'),
      anyBarrio: t('hero.anyBarrio'),
      go: t('hero.go'),
      includes: t('hero.includes'),
      badges: { tour: t('hero.badges.tour'), model: t('hero.badges.model'), plan: t('hero.badges.plan'), walk: t('hero.badges.walk') },
    },
    results: {
      title: t('results.title', { city: t('city') }),
      count: { one: t('results.count', { n: 1 }).replace('1', '#'), other: t('results.count', { n: 7 }).replace('7', '#') },
      sort: t('results.sort'),
      sortFeatured: t('results.sortFeatured'),
      sortArea: t('results.sortArea'),
      sortRooms: t('results.sortRooms'),
      view: t('results.view'),
      list: t('results.list'),
      map: t('results.map'),
      empty: t('results.empty'),
      reset: t('results.reset'),
      mapLabel: t('results.mapLabel'),
      mapNote: t('results.mapNote'),
      river: t('results.river'),
      park: t('results.park'),
      cleared: t('results.cleared'),
      undo: t('results.undo'),
      mine: t('results.mine'),
      mineCount: { one: t('results.mineCount', { n: 1 }).replace('1', '#'), other: t('results.mineCount', { n: 7 }).replace('7', '#') },
      mineOnly: t('results.mineOnly'),
      mineAll: t('results.mineAll'),
      mineClear: t('results.mineClear'),
      mineNote: t('results.mineNote'),
      mineEmpty: t('results.mineEmpty'),
    },
    types,
    ops,
    must: mustChip,
    wishRooms: t('finder.wishRooms', { n: '{n}' }),
  });

  const finder = (): FinderText => {
    const words: Words = {
      op: rec(OPS, (o) => t(`finder.words.op.${o}`)),
      type: rec(TYPES, (x) => t(`finder.words.type.${x}`)),
      must: rec(MUSTS, (m) => t(`finder.words.must.${m}`)) as Record<Must, string>,
      rooms: t('finder.words.rooms'),
      numbers: t('finder.words.numbers'),
    };
    return {
      name: t('finder.name'),
      status: t('finder.status'),
      connecting: t('finder.connecting'),
      seal: tk('seal.scripted'),
      thinking: tk('pace.thinking'),
      thinkingShort: tk('pace.thinkingShort'),
      skip: tk('pace.skip'),
      input: t('finder.input'),
      placeholder: t('finder.placeholder'),
      send: t('finder.send'),
      restart: t('finder.restart'),
      hello: t('finder.hello'),
      askType: t('finder.askType'),
      askRooms: t('finder.askRooms'),
      askMust: t('finder.askMust'),
      any: t('finder.any'),
      done: t('finder.done'),
      nothing: t('finder.nothing'),
      roomsAtLeast: t('finder.roomsAtLeast', { n: '{n}' }),
      understood: t('finder.understood', { list: '{list}' }),
      notUnderstood: t('finder.notUnderstood'),
      found: { one: t('finder.found', { n: 1 }).replace('1', '#'), other: t('finder.found', { n: 7 }).replace('7', '#') },
      closest: t('finder.closest'),
      missing: t('finder.missing', { list: '{list}' }),
      seeAll: t('finder.seeAll'),
      open: t('finder.open'),
      and: t('finder.and'),
      what: { op: t('finder.what.op'), type: t('finder.what.type'), rooms: t('finder.what.rooms') },
      must: rec(MUSTS, (m) => t(`finder.must.${m}`)) as Record<Must, string>,
      mustChip: mustChip as Record<Must, string>,
      wishOp: rec(OPS, (o) => t(`finder.wishOp.${o}`)),
      wishType: rec(TYPES, (x) => t(`finder.wishType.${x}`)),
      wishRooms: t('finder.wishRooms', { n: '{n}' }),
      ops,
      types,
      words,
      demo: t('demoBadge'),
    };
  };

  const auction = (): AuctionText =>
    ({
      ...Object.fromEntries(
        ['title', 'lead', 'simNote', 'enter', 'base', 'current', 'minNext', 'timeLeft', 'leading', 'you', 'reserveMet', 'reserveNot', 'history', 'noBids', 'wonTitle', 'lostTitle', 'noSaleTitle', 'noSale', 'again', 'justNow', 'closed', 'opensIn', 'clock'].map((k) => [
          k,
          t(`auction.${k}`),
        ]),
      ),
      bid: t('auction.bid', { amount: '{amount}' }),
      extended: t('auction.extended', { s: '{s}' }),
      outbid: t('auction.outbid', { name: '{name}' }),
      bidder: t('auction.bidder', { n: '{n}' }),
      watchers: t('auction.watchers', { n: '{n}' }),
      sent: t('auction.sent', { amount: '{amount}' }),
      newBid: t('auction.newBid', { name: '{name}', amount: '{amount}' }),
      won: t('auction.won', { amount: '{amount}' }),
      lost: t('auction.lost', { name: '{name}', amount: '{amount}' }),
      ago: t('auction.ago', { s: '{s}' }),
      demoBadge: t('demoBadge'),
      live: t('band.live'),
      rules: {
        label: t('auction.rules.label'),
        increment: t('auction.rules.increment', { amount: '{amount}' }),
        extend: t('auction.rules.extend', { s: '{s}' }),
        reserve: t('auction.rules.reserve'),
      },
    }) as AuctionText;

  const liveLot = (): LiveLotText => ({
    live: t('band.live'),
    closed: t('auction.closed'),
    current: t('auction.current'),
    base: t('auction.base'),
    opensIn: t('auction.opensIn'),
    clock: t('auction.clock'),
    bidder: t('auction.bidder', { n: '{n}' }),
    ago: t('auction.ago', { s: '{s}' }),
    justNow: t('auction.justNow'),
    lost: t('auction.lost', { name: '{name}', amount: '{amount}' }),
    noSale: t('auction.noSale'),
  });

  return { t, header, footer, search, finder, auction, liveLot };
}
