import type { Metadata, Viewport } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { I } from '@/components/portal/glyphs';
import { routing, localeTags, type Locale } from '@/i18n/routing';
import { DemoLink, PortalLink, Tour360Link } from '@/components/SiteNav';
import { cardData, cardText, still } from '@/components/portal/data';
import { Still } from '@/components/portal/Still';
import { Enter } from '@/components/portal/Enter';
import { Finder } from '@/components/portal/Finder';
import { LiveLot } from '@/components/portal/LiveAuction';
import { Plate, PlateRun } from '@/components/portal/Plates';
import { Stamp } from '@/components/portal/Stamp';
import { EVERY_ICON } from '@/components/portal/icons';
import { PortalFooter, PortalHeader } from '@/components/portal/PortalChrome';
import { PortalLoader } from '@/components/portal/Loader';
import { PortalSearch } from '@/components/portal/PortalSearch';
import { portalTexts } from '@/components/portal/texts';
import { absoluteUrl, BASE_PATH } from '@/lib/env';
import { LISTINGS, listingById } from '@/lib/homes/listings';
import { whatsappUrl } from '@/lib/whatsapp';
import '@/components/portal/portal.css';

export const viewport: Viewport = { themeColor: '#F7F4EE', colorScheme: 'light' };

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

/** Where each neighborhood's name goes on the illustrated map, next to its listing's pin. */
const BARRIO_LABEL: Record<string, [number, number]> = { aurora: [300, 572], mirador: [610, 244], limonero: [470, 300], alamos: [228, 292] };

/**
 * The demo property portal (`/<locale>/propiedades/`), a light, premium portal of its own: the search over a big
 * picture, the listings with an illustrated map, the guided finder, the live auctions and what every listing brings.
 * Four fictitious listings («Demo»); the only real action is WhatsApp. Guide: docs/portal.md.
 */
export default async function PortalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const { t, header, footer, search, finder, liveLot } = await portalTexts(locale);
  const em = (chunks: React.ReactNode) => <em>{chunks}</em>;
  const href = (id: string) => `${BASE_PATH}/${l}/propiedades/${id}/`;
  const cards = LISTINGS.map((x) => cardData(t, x, l, href(x.id)));
  const barrios = LISTINGS.map((x) => ({ x: BARRIO_LABEL[x.id][0], y: BARRIO_LABEL[x.id][1], name: t(`listings.${x.id}.barrio`) }));
  const auctions = cards.filter((c) => c.op === 'subasta');
  const liveText = liveLot();

  return (
    <div className="pp">
      <PortalLoader brand={header.brand} sub={header.brandSub} />
      <a href="#contenido" className="sr-only-focusable pp-skip">
        {t('skip')}
      </a>
      <PortalHeader locale={l} locales={routing.locales} current="home" text={header} />

      <main id="contenido" tabIndex={-1}>
        <PortalSearch
          cards={cards}
          cardText={cardText(t)}
          text={search()}
          barrios={barrios}
          heroImage={still('hero')}
          heroAlt={t('hero.photo')}
          heroCopy={
            <>
              <h1 id="pp-hero-title" className="pp-hero-title">
                {t.rich('hero.title', { em })}
              </h1>
              <p className="pp-hero-lead">{t('hero.lead')}</p>
              <a href="#buscador" className="pp-hero-link">
                {t('hero.finderLink')}
                <I.arrowRight aria-hidden size={16} />
              </a>
            </>
          }
        />

        <Enter as="section" id="buscador" className="pp-finder" aria-labelledby="pp-finder-title">
          <div className="pp-finder-in container-x">
            <div className="pp-finder-copy">
              <p className="pp-kicker" data-pp-item="rise">
                {t('finder.label')}
              </p>
              <h2 id="pp-finder-title" className="pp-h2 pp-h2-xl" data-pp-item="rise">
                {t.rich('finder.title', { em })}
              </h2>
              <p className="pp-lead" data-pp-item="rise">
                {t('finder.lead')}
              </p>
            </div>
            <div data-pp-item="rise">
              <Finder listings={LISTINGS} cards={cards} text={finder()} examples={[t('finder.ex1'), t('finder.ex2'), t('finder.ex3')]} />
            </div>
          </div>
        </Enter>

        <Enter as="section" className="pp-band" aria-labelledby="pp-band-title">
          <div className="pp-band-in container-x">
            <div className="pp-band-copy" data-pp-item="rise">
              <p className="pp-kicker pp-kicker-light">
                <I.gavel aria-hidden size={16} />
                {t('band.label')}
              </p>
              <h2 id="pp-band-title" className="pp-h2 pp-h2-xl">
                {t.rich('band.title', { em })}
              </h2>
              <p className="pp-lead">{t('band.text')}</p>
              <PortalLink locale={l} path="subastas/" className="pp-btn pp-btn-ivory">
                {t('band.cta')}
                <I.arrowRight aria-hidden size={18} />
              </PortalLink>
            </div>
            <ul className="pp-band-list">
              {auctions.map((c) => (
                <li key={c.id} data-pp-item="rise">
                  <a href={`${c.href}#subasta`} className="pp-lot">
                    <Still set={c.photo} alt="" sizes="(min-width: 1000px) 340px, 100vw" />
                    <span className="pp-demo pp-lot-demo">{t('demoBadge')}</span>
                    <span className="pp-lot-body">
                      <span className="pp-lot-title">{c.title}</span>
                      <span className="pp-lot-place">{c.place}</span>
                      <LiveLot id={c.id} auction={listingById(c.id).auction!} locale={l} text={liveText} pill />
                      <span className="pp-lot-foot">
                        <span className="pp-lot-go">
                          {t('band.room')}
                          <I.arrowRight aria-hidden size={16} />
                        </span>
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Enter>

        <Enter as="section" className="pp-every container-x" aria-labelledby="pp-every-title">
          <div className="pp-every-media" data-pp-item="open">
            <Still set={still('alamos/maqueta')} alt={t('every.image')} sizes="(min-width: 1000px) 640px, 100vw" />
          </div>
          <div className="pp-every-copy">
            <p className="pp-kicker" data-pp-item="rise">
              {t('every.label')}
            </p>
            <h2 id="pp-every-title" className="pp-h2 pp-h2-xl" data-pp-item="rise">
              {t.rich('every.title', { em })}
            </h2>
            <PlateRun className="pp-every-list">
              {(Object.keys(EVERY_ICON) as (keyof typeof EVERY_ICON)[]).map((k) => (
                <li key={k} data-pp-item="rise">
                  <Plate kind={k} size={44} />
                  <div>
                    <h3>{t(`every.items.${k}.name`)}</h3>
                    <p>{t(`every.items.${k}.text`)}</p>
                  </div>
                </li>
              ))}
            </PlateRun>
          </div>
        </Enter>

        <Enter as="section" id="inmobiliarias" className="pp-agencies container-x" aria-labelledby="pp-agencies-title">
          <div className="pp-agencies-card" data-pp-item="rise">
            <Stamp text={t('agencies.stamp')} />
            <div>
              <h2 id="pp-agencies-title" className="pp-h2 pp-h2-xl">
                {t.rich('agencies.title', { em })}
              </h2>
              <p className="pp-lead">{t('agencies.text')}</p>
            </div>
            <div className="pp-agencies-actions">
              <a href={whatsappUrl(t('agencies.message'))} target="_blank" rel="noopener noreferrer" className="pp-btn pp-btn-solid">
                <I.chat aria-hidden size={18} />
                {t('agencies.whatsapp')}
              </a>
              <DemoLink locale={l} className="pp-btn pp-btn-line">
                {t('agencies.demo')}
              </DemoLink>
              <Tour360Link locale={l} className="pp-btn pp-btn-line">
                {t('agencies.tour')}
              </Tour360Link>
            </div>
          </div>
        </Enter>
      </main>

      <PortalFooter locale={l} text={footer} />
    </div>
  );
}
