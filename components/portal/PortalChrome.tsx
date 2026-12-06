'use client';

import type { Locale } from '@/lib/handoff';
import { BASE_PATH } from '@/lib/env';
import { BackToEclipse, siteHref, tour360Href, portalHref } from '@/components/SiteNav';
import { demoSearch } from '@/lib/landing-route';
import { useSearch } from '@/lib/useSearch';
import { Mark } from './icons';

const LOCALE_TAGS: Record<Locale, string> = { es: 'es-AR', en: 'en', pt: 'pt-BR' };

export interface HeaderText {
  brand: string;
  brandSub: string;
  home: string;
  nav: string;
  buy: string;
  rent: string;
  auctions: string;
  finder: string;
  agencies: string;
  toSite: string;
  demo: string;
  languageLabel: string;
  languages: Record<Locale, string>;
}

function Lockup({ text }: { text: Pick<HeaderText, 'brand' | 'brandSub'> }) {
  return (
    <>
      <Mark className="pp-logo-mark" />
      <span className="pp-logo-words">
        <span className="pp-logo-brand">{text.brand}</span>
        <span className="pp-logo-sub">{text.brandSub}</span>
      </span>
    </>
  );
}

/**
 * The portal's header, on every page under `/propiedades/`: its name, the sections (buy and rent filter the results,
 * auctions has its page, the finder is a section of the home), the languages (staying on the same page) and the way to
 * Eclipse's own site. «Demo» always shows. Sticky, light, 64 px; on phones the sections go to a second, scrollable row.
 */
export function PortalHeader({
  locale,
  locales,
  path = '',
  current,
  text,
}: {
  locale: Locale;
  locales: readonly Locale[];
  /** The page under `/propiedades/`, so the languages stay on it. */
  path?: string;
  current: 'home' | 'auctions' | null;
  text: HeaderText;
}) {
  const search = useSearch();
  const home = portalHref(locale, search);
  const links = [
    { key: 'buy', href: `${home}#comprar`, label: text.buy },
    { key: 'rent', href: `${home}#alquilar`, label: text.rent },
    { key: 'auctions', href: portalHref(locale, search, 'subastas/'), label: text.auctions, current: current === 'auctions' },
    { key: 'finder', href: `${home}#buscador`, label: text.finder },
  ];
  return (
    <header className="pp-head">
      <div className="pp-head-in container-x">
        <a href={home} className="pp-logo" aria-label={`${text.brand} ${text.brandSub} · ${text.home}`} aria-current={current === 'home' ? 'page' : undefined}>
          <Lockup text={text} />
        </a>
        <nav aria-label={text.nav} className="pp-nav">
          <ul>
            {links.map((l) => (
              <li key={l.key}>
                <a href={l.href} aria-current={l.current ? 'page' : undefined}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="pp-head-end">
          <span className="pp-demo">{text.demo}</span>
          <nav aria-label={text.languageLabel}>
            <ul className="pp-langs">
              {locales.map((l) => (
                <li key={l}>
                  <a href={portalHref(l, search, path)} hrefLang={LOCALE_TAGS[l]} lang={LOCALE_TAGS[l]} aria-current={l === locale ? 'page' : undefined}>
                    {l}
                    <span className="sr-only">: {text.languages[l]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <a href={`${home}#inmobiliarias`} className="pp-btn pp-btn-line pp-btn-sm pp-head-cta">
            {text.agencies}
          </a>
        </div>
      </div>
    </header>
  );
}

export interface FooterText {
  brand: string;
  brandSub: string;
  tagline: string;
  search: string;
  buy: string;
  rent: string;
  auctions: string;
  finder: string;
  eclipse: string;
  site: string;
  tour: string;
  demo: string;
  back: string;
  legal: string;
}

/** The portal's footer: its name, where to search, Eclipse's pages and the demo's legal line. */
export function PortalFooter({ locale, text }: { locale: Locale; text: FooterText }) {
  const search = useSearch();
  const home = portalHref(locale, search);
  return (
    <footer className="pp-foot">
      <div className="pp-foot-in container-x">
        <div className="pp-foot-brand">
          <a href={home} className="pp-logo pp-logo-inverse">
            <Lockup text={text} />
          </a>
          <p>{text.tagline}</p>
        </div>
        <nav aria-label={text.search} className="pp-foot-col">
          <p>{text.search}</p>
          <ul>
            <li>
              <a href={`${home}#comprar`}>{text.buy}</a>
            </li>
            <li>
              <a href={`${home}#alquilar`}>{text.rent}</a>
            </li>
            <li>
              <a href={portalHref(locale, search, 'subastas/')}>{text.auctions}</a>
            </li>
            <li>
              <a href={`${home}#buscador`}>{text.finder}</a>
            </li>
          </ul>
        </nav>
        <nav aria-label={text.eclipse} className="pp-foot-col">
          <p>{text.eclipse}</p>
          <ul>
            <li>
              <a href={siteHref(locale, search)}>{text.site}</a>
            </li>
            <li>
              <a href={tour360Href(locale, search)}>{text.tour}</a>
            </li>
            <li>
              <a href={`${BASE_PATH}/${locale}/demo/${demoSearch(locale, search, null)}`}>{text.demo}</a>
            </li>
            <li>
              <BackToEclipse locale={locale}>{text.back}</BackToEclipse>
            </li>
          </ul>
        </nav>
      </div>
      <p className="pp-foot-legal container-x">{text.legal}</p>
    </footer>
  );
}
