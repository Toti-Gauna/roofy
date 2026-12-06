import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ArrowRight, Box, Gavel, LayoutGrid, MessageCircle, Route, View } from 'lucide-react';
import { routing, localeTags, type Locale } from '@/i18n/routing';
import { BackToEclipse, DemoLink, PortalLink, SiteNav, Tour360Link } from '@/components/SiteNav';
import { Browser, type BrowserText } from '@/components/portal/Browser';
import { PortalBar } from '@/components/portal/PortalBar';
import { cardData } from '@/components/portal/data';
import { absoluteUrl, BASE_PATH } from '@/lib/env';
import { LISTINGS } from '@/lib/homes/listings';
import { whatsappUrl } from '@/lib/whatsapp';
import '@/components/site/site.css';
import '@/components/site/offer.css';
import '@/components/tour360/page.css';
import '@/components/homes/viewer.css';
import '@/components/portal/portal.css';

const WHY = [
  ['tour', View],
  ['model', Box],
  ['plan', LayoutGrid],
  ['walk', Route],
  ['auction', Gavel],
] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'portalMeta' });
  return {
    title: t('title'),
    description: t('description'),
    // Test publication: not indexed until the commercial launch (lote 3.9).
    robots: { index: false, follow: false },
    alternates: {
      canonical: absoluteUrl(`/${locale}/propiedades/`),
      languages: Object.fromEntries(routing.locales.map((l) => [localeTags[l], absoluteUrl(`/${l}/propiedades/`)])),
    },
  };
}

/**
 * The demo property portal (`/<locale>/propiedades/`): four fictitious listings («Demo»), each with a 360° tour, a 3D
 * model, the full floor plan and a walkthrough drawn on the plan, and live auctions (simulated). It shows agencies what
 * Eclipse can build; the only real action is WhatsApp. Guide: docs/portal.md.
 */
export default async function PortalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'portal' });
  const ts = await getTranslations({ locale, namespace: 'site' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tl = await getTranslations({ locale, namespace: 'languages' });
  const em = (chunks: React.ReactNode) => <em>{chunks}</em>;

  const cards = LISTINGS.map((x) => cardData(t, x, l, `${BASE_PATH}/${l}/propiedades/${x.id}/`));
  const browser: BrowserText = {
    label: t('filters.label'),
    op: t('filters.op'),
    type: t('filters.type'),
    rooms: t('filters.rooms'),
    sort: t('filters.sort'),
    all: t('filters.all'),
    allTypes: t('filters.allTypes'),
    anyRooms: t('filters.anyRooms'),
    roomsMin: t('filters.roomsMin', { n: '{n}' }),
    sortFeatured: t('filters.sortFeatured'),
    sortArea: t('filters.sortArea'),
    sortRooms: t('filters.sortRooms'),
    results: { one: t('filters.results', { n: 1 }).replace('1', '#'), other: t('filters.results', { n: 7 }).replace('7', '#') },
    empty: t('filters.empty'),
    reset: t('filters.reset'),
    ops: { venta: t('op.venta'), alquiler: t('op.alquiler'), subasta: t('op.subasta') },
    types: { casa: t('type.casa'), departamento: t('type.departamento'), ph: t('type.ph') },
    card: {
      photo: t('card.photo'),
      plan: t('card.plan'),
      view: t('card.view'),
      tour: t('card.tour'),
      model: t('card.model'),
      fullPlan: t('card.fullPlan'),
      live: t('card.live'),
    },
    demoBadge: t('demoBadge'),
  };

  return (
    <>
      <a href="#contenido" className="sr-only-focusable site-skip">
        {t('skip')}
      </a>
      <div className="site theme-dark pt">
        <header>
          <div className="tp-top container-x">
            <SiteNav
              locale={l}
              locales={routing.locales}
              page="portal"
              text={{ languageLabel: tl('label'), lead: t('toSite'), languages: { es: tl('es'), en: tl('en'), pt: tl('pt') } }}
            />
          </div>
          <PortalBar
            locale={l}
            current="all"
            text={{ brand: t('brand'), brandSub: t('brandSub'), nav: t('nav.label'), all: t('nav.all'), auctions: t('nav.auctions'), demo: t('demoBadge') }}
          />
        </header>

        <main id="contenido" tabIndex={-1}>
          <section aria-labelledby="pt-title" className="pt-hero container-x">
            <div aria-hidden className="tp-light" />
            <p className="label tp-index">
              <span className="readout">3D</span>
              <span>{t('hero.label')}</span>
            </p>
            <h1 id="pt-title" className="display tp-title pt-title">
              {t.rich('hero.title', { em })}
            </h1>
            <p className="tp-lead">{t('hero.lead')}</p>
            <p className="pt-demo-note">
              <span className="site-demo">{t('demoBadge')}</span> {t('demoNote')}
            </p>
          </section>

          <section aria-label={t('nav.all')} className="container-x pt-results">
            <Browser cards={cards} text={browser} />
          </section>

          <section aria-labelledby="pt-auctions" className="container-x">
            <div className="pt-banner">
              <Gavel aria-hidden size={28} className="pt-banner-icon" />
              <div>
                <h2 id="pt-auctions" className="pt-banner-title">
                  {t('auctionsBanner.title')}
                </h2>
                <p className="pt-banner-text">{t('auctionsBanner.text')}</p>
              </div>
              <PortalLink locale={l} path="subastas/" className="btn btn-ghost btn-sm">
                {t('auctionsBanner.cta')}
                <ArrowRight aria-hidden size={16} />
              </PortalLink>
            </div>
          </section>

          <section aria-labelledby="pt-why" className="tp-gets pt-why">
            <div className="container-x">
              <p className="label tp-index">
                <span className="readout">02</span>
                <span>{t('why.section')}</span>
              </p>
              <h2 id="pt-why" className="display tp-h2">
                {t.rich('why.title', { em })}
              </h2>
              <ul className="pt-why-list">
                {WHY.map(([k, Icon]) => (
                  <li key={k}>
                    <Icon aria-hidden size={20} />
                    <h3>{t(`why.items.${k}.name`)}</h3>
                    <p>{t(`why.items.${k}.text`)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section aria-labelledby="pt-agencies" className="tp-cta container-x">
            <h2 id="pt-agencies" className="display tp-h2">
              {t.rich('agencies.title', { em })}
            </h2>
            <p className="tp-lead">{t('agencies.text')}</p>
            <div className="tp-cta-actions">
              <a href={whatsappUrl(t('agencies.message'))} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <MessageCircle aria-hidden size={18} />
                {t('agencies.whatsapp')}
              </a>
              <DemoLink locale={l} className="btn btn-ghost btn-sm">
                {t('agencies.demo')}
              </DemoLink>
              <Tour360Link locale={l} className="btn btn-ghost btn-sm">
                {t('agencies.tour')}
              </Tour360Link>
            </div>
          </section>
        </main>

        <footer aria-label={ts('footer.label')} className="site-foot container-x">
          <BackToEclipse locale={l} className="btn btn-ghost btn-sm">
            {th('back')}
          </BackToEclipse>
          <p className="label">{ts('footer.note')}</p>
        </footer>
      </div>
    </>
  );
}
