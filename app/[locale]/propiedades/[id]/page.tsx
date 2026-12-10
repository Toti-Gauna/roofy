import type { Metadata, Viewport } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { I } from '@/components/portal/glyphs';
import { routing, localeTags, type Locale } from '@/i18n/routing';
import { PortalLink } from '@/components/SiteNav';
import { HomeViewer } from '@/components/homes/HomeViewer';
import { PlanView } from '@/components/homes/PlanView';
import { decimal, roomName, viewerText } from '@/components/homes/viewerText';
import { AuctionRoom } from '@/components/portal/AuctionRoom';
import { CityMap } from '@/components/portal/CityMap';
import { Enter } from '@/components/portal/Enter';
import { Tally } from '@/components/portal/Tally';
import { cardData, cardText, factList, photoUrl, priceTexts, still } from '@/components/portal/data';
import { FACT_ICON, FEATURE_ICON } from '@/components/portal/icons';
import { ListingCard } from '@/components/portal/ListingCard';
import { ListingGallery } from '@/components/portal/ListingGallery';
import { PortalFooter, PortalHeader } from '@/components/portal/PortalChrome';
import { PortalLoader } from '@/components/portal/Loader';
import { portalTexts } from '@/components/portal/texts';
import { absoluteUrl, BASE_PATH } from '@/lib/env';
import { LISTINGS } from '@/lib/homes/listings';
import { coreBounds, innerSize, roomArea } from '@/lib/homes/model';
import { whatsappUrl } from '@/lib/whatsapp';
import '@/components/homes/viewer.css';
import '@/components/portal/portal.css';

export const dynamicParams = false;
export const viewport: Viewport = { themeColor: '#F7F4EE', colorScheme: 'light' };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => LISTINGS.map((l) => ({ locale, id: l.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const listing = LISTINGS.find((x) => x.id === id);
  if (!hasLocale(routing.locales, locale) || !listing) return {};
  const t = await getTranslations({ locale, namespace: 'portal' });
  const tm = await getTranslations({ locale, namespace: 'portalMeta' });
  return {
    title: `${t(`listings.${id}.name`)} · ${t(`listings.${id}.title`)} (${t('demoBadge')})`,
    description: `${t(`listings.${id}.description`)} ${tm('description')}`,
    robots: { index: false, follow: false },
    alternates: {
      canonical: absoluteUrl(`/${locale}/propiedades/${id}/`),
      languages: Object.fromEntries(routing.locales.map((l) => [localeTags[l], absoluteUrl(`/${l}/propiedades/${id}/`)])),
    },
  };
}

/**
 * A listing of the demo portal (`/<locale>/propiedades/<id>/`): the pictures (rendered from the same model), the key
 * facts, the description, the home in 3D (360° tour, cut-away model, walkthrough drawn on the plan), the full plan with
 * every room's size, where it is (illustrative map), and beside it the price or the live auction room (simulated) and the
 * fictitious agency. Labelled «Demo»; nothing is sent.
 */
export default async function ListingPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const listing = LISTINGS.find((x) => x.id === id);
  if (!hasLocale(routing.locales, locale) || !listing) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const { t, header, footer, auction } = await portalTexts(locale);
  const th = await getTranslations({ locale, namespace: 'homes' });
  const em = (chunks: React.ReactNode) => <em>{chunks}</em>;

  const home = listing.home;
  const name = t(`listings.${id}.name`);
  const barrio = t(`listings.${id}.barrio`);
  const place = t('place', { barrio, city: t('city') });
  const viewer = viewerText(th, home, name, l);
  const { price, note } = priceTexts(t, listing, l);
  // The price as parts, so it can run up to its value when it comes into view (Tally).
  const self = cardData(t, listing, l, '');
  const runningPrice = <Tally value={self.priceValue} around={self.priceAround} locale={l} />;
  const core = coreBounds(home);
  const meters = (n: number) => th('plan.meters', { m: decimal(l, n) });
  const a = listing.auction;
  const href = (x: string) => `${BASE_PATH}/${l}/propiedades/${x}/`;
  const others = LISTINGS.filter((x) => x.id !== id).map((x) => cardData(t, x, l, href(x.id)));
  // «{m} m²» split around the number, so the area can count up with the words of the page's language.
  const areaAround = th('plan.area', { m: '\u0000' }).split('\u0000') as [string, string];
  const rooms = home.rooms.filter((r) => (r.interior || r.covered || r.kind === 'balcon' || r.kind === 'patio') && roomArea(r) < 60);

  return (
    <div className="pp">
      <PortalLoader brand={header.brand} sub={header.brandSub} />
      <a href="#contenido" className="sr-only-focusable pp-skip">
        {t('skip')}
      </a>
      <PortalHeader locale={l} locales={routing.locales} path={`${id}/`} current={a ? 'auctions' : null} text={header} />

      <main id="contenido" tabIndex={-1} className="pp-listing container-x">
        <nav aria-label={t('listing.breadcrumb')} className="pp-crumbs">
          <ol>
            <li>
              <PortalLink locale={l}>{t('header.home')}</PortalLink>
            </li>
            <li aria-hidden>
              <I.chevronRight size={14} />
            </li>
            <li>{a ? <PortalLink locale={l} path="subastas/">{t('header.auctions')}</PortalLink> : t(`op.${listing.op}`)}</li>
            <li aria-hidden>
              <I.chevronRight size={14} />
            </li>
            <li aria-current="page">{name}</li>
          </ol>
        </nav>

        <ListingGallery
          shots={listing.shots.map((s) => ({ set: still(`${id}/${s}`), alt: t(`listing.shots.${s}`) }))}
          demo={t('demoBadge')}
          text={{ label: t('listing.gallery'), tour: t('listing.openTour'), model: t('listing.openModel'), walk: t('listing.openWalk') }}
        />

        <div className="pp-detail">
          <div className="pp-detail-main">
            <header className="pp-title-block">
              <p className="pp-tags">
                <span className="pp-pill" data-op={listing.op}>
                  {a ? t('card.live') : t(`op.${listing.op}`)}
                </span>
                <span className="pp-pill pp-pill-quiet">{t(`type.${listing.type}`)}</span>
                <span className="pp-demo">{t('demoBadge')}</span>
              </p>
              <h1 className="pp-title">{t(`listings.${id}.title`)}</h1>
              <p className="pp-place">
                <I.pin aria-hidden size={16} />
                {name} · {place}
              </p>
              <p className="pp-price-mobile">
                <span className="pp-price pp-price-xl">{runningPrice}</span>
                {note ? <span className="pp-card-note">{note}</span> : null}
              </p>
            </header>

            <section aria-labelledby="pp-facts" className="pp-section">
              <h2 id="pp-facts" className="sr-only">
                {t('listing.keyFacts')}
              </h2>
              <ul className="pp-facts">
                {factList(t, listing).map((f) => {
                  const Icon = FACT_ICON[f.key];
                  return (
                    <li key={f.key}>
                      <Icon aria-hidden size={20} />
                      <span>{f.text}</span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <Enter as="section" aria-labelledby="pp-desc" className="pp-section">
              <h2 id="pp-desc" className="pp-h3">
                {t('listing.description')}
              </h2>
              <p className="pp-text">{t(`listings.${id}.description`)}</p>
              <h3 className="pp-h4">{t('listing.features')}</h3>
              <ul className="pp-features">
                {listing.features.map((f) => {
                  const Icon = FEATURE_ICON[f] ?? I.check;
                  return (
                    <li key={f} data-pp-item="rise">
                      <span className="pp-icon pp-icon-sm">
                        <Icon aria-hidden size={16} />
                      </span>
                      {t(`features.${f}`)}
                    </li>
                  );
                })}
              </ul>
            </Enter>
          </div>

          <aside className="pp-aside" aria-label={t('listing.sticky')}>
            {a ? (
              <div id="subasta" className="pp-aside-card">
                <AuctionRoom id={id} auction={a} locale={l} text={auction()} />
              </div>
            ) : (
              <div className="pp-aside-card pp-aside-price">
                <p className="pp-aside-label">{t('listing.price')}</p>
                <p className="pp-price pp-price-xl">{runningPrice}</p>
                {note ? <p className="pp-card-note">{note}</p> : null}
                <a href="#recorrido" className="pp-btn pp-btn-solid pp-btn-block">
                  <I.tour aria-hidden size={18} />
                  {t('listing.visit')}
                </a>
              </div>
            )}
            <div className="pp-aside-card pp-agency">
              <div className="pp-agency-head">
                <span aria-hidden className="pp-agency-logo">
                  {t('listing.agencyInitials')}
                </span>
                <div>
                  <p className="pp-aside-label">{t('listing.publisher')}</p>
                  <p className="pp-agency-name">{t('listing.agency')}</p>
                </div>
              </div>
              <p className="pp-note">
                <span className="pp-pill pp-pill-quiet">{t('listing.agencyNote')}</span>
              </p>
              <p className="pp-note">{t('listing.contactNote')}</p>
              <a href={whatsappUrl(t('listing.ctaMessage'))} target="_blank" rel="noopener noreferrer" className="pp-btn pp-btn-line pp-btn-block">
                <I.chat aria-hidden size={18} />
                {t('listing.cta')}
              </a>
            </div>
          </aside>
        </div>

        <Enter as="section" id="recorrido" aria-labelledby="pp-stage-title" className="pp-stage theme-dark">
          <div className="pp-stage-head" data-pp-item="rise">
            <p className="pp-kicker pp-kicker-light">{t('listing.viewerLabel')}</p>
            <h2 id="pp-stage-title" className="pp-h2 pp-h2-xl">
              {t.rich('listing.viewerTitle', { em })}
            </h2>
            <p className="pp-lead">{t('listing.viewerLead')}</p>
          </div>
          <HomeViewer homeId={id} text={viewer} posterUrl={photoUrl(id, listing.shots[0])} modes={['tour', 'model', 'walk']} locale={l} primary={!a} look="portal" />
        </Enter>

        <Enter as="section" aria-labelledby="pp-plan" className="pp-section pp-plan">
          <h2 id="pp-plan" className="pp-h3">
            {t('listing.plan')}
          </h2>
          <div className="pp-plan-grid">
            <div className="pp-plan-paper" data-pp-item="open">
              <PlanView
                home={home}
                variant="full"
                labels={viewer.planLabels}
                title={th('plan.title', { home: name })}
                dims={{ width: meters(core.x1 - core.x0), depth: meters(core.z1 - core.z0) }}
              />
            </div>
            <div>
              <table className="pp-rooms">
                <caption className="pp-h4">{t('listing.roomsTable')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('listing.room')}</th>
                    <th scope="col">{t('listing.size')}</th>
                    <th scope="col">{t('listing.area')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((r) => {
                    const [w, d] = innerSize(r);
                    return (
                      <tr key={r.id} data-pp-item="rise">
                        <th scope="row">{roomName(th, r)}</th>
                        <td>{th('plan.size', { w: decimal(l, w), d: decimal(l, d) })}</td>
                        <td>
                          <Tally value={roomArea(r)} decimals={1} locale={l} around={areaAround} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="pp-note">{t('listing.planNote')}</p>
            </div>
          </div>
        </Enter>

        <section aria-labelledby="pp-where" className="pp-section">
          <h2 id="pp-where" className="pp-h3">
            {t('listing.location')}
          </h2>
          <p className="pp-place">
            <I.pin aria-hidden size={16} />
            {place}
          </p>
          <CityMap
            className="pp-map-wide"
            focus={listing.map}
            pins={[{ id, x: listing.map[0], y: listing.map[1], label: price, name: `${name}: ${price}`, active: true }]}
            barrios={[{ x: listing.map[0] - 60, y: listing.map[1] + 64, name: barrio }]}
            text={{ label: t('listing.location'), note: t('listing.locationNote'), river: t('results.river'), park: t('results.park') }}
          />
        </section>

        <Enter as="section" aria-labelledby="pp-similar" className="pp-section">
          <div className="pp-section-head">
            <h2 id="pp-similar" className="pp-h3">
              {t('listing.similar')}
            </h2>
            <PortalLink locale={l} className="pp-link">
              {t('listing.back')}
              <I.arrowRight aria-hidden size={16} />
            </PortalLink>
          </div>
          <ul className="pp-grid pp-grid-3">
            {others.map((c) => (
              <li key={c.id} data-pp-item="rise">
                <ListingCard card={c} text={cardText(t)} sizes="sm" />
              </li>
            ))}
          </ul>
        </Enter>
      </main>

      <PortalFooter locale={l} text={footer} />
    </div>
  );
}
