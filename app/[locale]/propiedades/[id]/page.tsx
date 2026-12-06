import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ArrowLeft, Check, MessageCircle } from 'lucide-react';
import { routing, localeTags, type Locale } from '@/i18n/routing';
import { BackToEclipse, PortalLink, SiteNav } from '@/components/SiteNav';
import { HomeViewer } from '@/components/homes/HomeViewer';
import { PlanView } from '@/components/homes/PlanView';
import { decimal, roomName, viewerText } from '@/components/homes/viewerText';
import { AuctionRoom, type AuctionText } from '@/components/portal/AuctionRoom';
import { PortalBar } from '@/components/portal/PortalBar';
import { facts, photoUrl, priceTexts } from '@/components/portal/data';
import { absoluteUrl } from '@/lib/env';
import { LISTINGS, formatMoney } from '@/lib/homes/listings';
import { coreBounds, innerSize, roomArea } from '@/lib/homes/model';
import { whatsappUrl } from '@/lib/whatsapp';
import '@/components/site/site.css';
import '@/components/tour360/page.css';
import '@/components/homes/viewer.css';
import '@/components/portal/portal.css';

export const dynamicParams = false;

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
 * A listing of the demo portal (`/<locale>/propiedades/<id>/`): the home in 3D (360° tour, cut-away model, walkthrough
 * drawn on the plan), its sheet, description and features, the full floor plan with every room's size, the pictures
 * (rendered from the same model) and, for an auction, the live room (simulated). Fictitious and labelled «Demo».
 */
export default async function ListingPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const listing = LISTINGS.find((x) => x.id === id);
  if (!hasLocale(routing.locales, locale) || !listing) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'portal' });
  const th = await getTranslations({ locale, namespace: 'homes' });
  const ts = await getTranslations({ locale, namespace: 'site' });
  const tho = await getTranslations({ locale, namespace: 'home' });
  const tl = await getTranslations({ locale, namespace: 'languages' });

  const home = listing.home;
  const name = t(`listings.${id}.name`);
  const viewer = viewerText(th, home, name, l);
  const { price, note } = priceTexts(t, listing, l);
  const core = coreBounds(home);
  const meters = (n: number) => th('plan.meters', { m: decimal(l, n) });
  const a = listing.auction;
  const auctionText: AuctionText | null = a
    ? {
        ...Object.fromEntries(
          [
            'title', 'lead', 'simNote', 'enter', 'base', 'current', 'minNext', 'timeLeft', 'leading', 'you', 'reserveMet', 'reserveNot',
            'history', 'noBids', 'wonTitle', 'lostTitle', 'noSaleTitle', 'noSale', 'again', 'justNow',
          ].map((k) => [k, t(`auction.${k}`)]),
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
        rules: {
          label: t('auction.rules.label'),
          increment: t('auction.rules.increment', { amount: '{amount}' }),
          extend: t('auction.rules.extend', { s: '{s}' }),
          reserve: t('auction.rules.reserve'),
        },
      } as AuctionText
    : null;
  const others = LISTINGS.filter((x) => x.id !== id);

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
              portalPath={`${id}/`}
              text={{ languageLabel: tl('label'), lead: t('toSite'), languages: { es: tl('es'), en: tl('en'), pt: tl('pt') } }}
            />
          </div>
          <PortalBar
            locale={l}
            current={null}
            text={{ brand: t('brand'), brandSub: t('brandSub'), nav: t('nav.label'), all: t('nav.all'), auctions: t('nav.auctions'), demo: t('demoBadge') }}
          />
        </header>

        <main id="contenido" tabIndex={-1} className="container-x pl">
          <nav aria-label={t('listing.breadcrumb')} className="pl-crumbs">
            <PortalLink locale={l} className="pl-back">
              <ArrowLeft aria-hidden size={16} />
              {t('listing.back')}
            </PortalLink>
          </nav>

          <div className="pl-head">
            <div>
              <p className="pl-tags">
                <span className="pt-tag" data-op={listing.op}>
                  {a ? t('card.live') : t(`op.${listing.op}`)}
                </span>
                <span className="pl-type">{t(`type.${listing.type}`)}</span>
                <span className="site-demo">{t('demoBadge')}</span>
              </p>
              <h1 className="pl-title">{t(`listings.${id}.title`)}</h1>
              <p className="pl-place">
                {name} · {t(`listings.${id}.barrio`)}
              </p>
            </div>
            <p className="pl-price">
              <span className="readout">{price}</span>
              {note ? <span className="pt-card-note">{note}</span> : null}
            </p>
          </div>

          <section aria-label={t('listing.viewer')} className="pl-viewer">
            <HomeViewer homeId={id} text={viewer} posterUrl={photoUrl(id, listing.shots[0])} modes={['tour', 'model', 'walk']} locale={l} primary={!a} />
          </section>

          <div className="pl-grid">
            <aside className="pl-aside" aria-label={t('listing.price')}>
              {a && auctionText ? (
                <div id="subasta" className="pl-card">
                  <AuctionRoom auction={a} locale={l} text={auctionText} />
                </div>
              ) : (
                <div className="pl-card">
                  <p className="label">{t('listing.price')}</p>
                  <p className="pl-card-price readout">{formatMoney(listing.price, l)}</p>
                  {note ? <p className="pt-card-note">{note}</p> : null}
                </div>
              )}
              <div className="pl-card">
                <p className="label">{t('listing.publisher')}</p>
                <p className="pl-agency">{t('listing.agency')}</p>
                <p className="pl-note">{t('listing.agencyNote')}</p>
                <p className="pl-note">{t('listing.contactNote')}</p>
                <a href={whatsappUrl(t('listing.ctaMessage'))} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                  <MessageCircle aria-hidden size={16} />
                  {t('listing.cta')}
                </a>
              </div>
            </aside>
            <div className="pl-main">
              <section aria-labelledby="pl-sheet">
                <h2 id="pl-sheet" className="pl-h2">
                  {t('listing.sheet')}
                </h2>
                <ul className="tp-sheet-facts pl-facts">
                  {facts(t, listing).map((f) => (
                    <li key={f} className="readout">
                      {f}
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="pl-desc">
                <h2 id="pl-desc" className="pl-h2">
                  {t('listing.description')}
                </h2>
                <p className="pl-text">{t(`listings.${id}.description`)}</p>
                <h3 className="pl-h3">{t('listing.features')}</h3>
                <ul className="pl-features">
                  {listing.features.map((f) => (
                    <li key={f}>
                      <Check aria-hidden size={16} />
                      {t(`features.${f}`)}
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="pl-plan" className="pl-plan">
                <h2 id="pl-plan" className="pl-h2">
                  {t('listing.plan')}
                </h2>
                <div className="pl-plan-paper">
                  <PlanView
                    home={home}
                    variant="full"
                    labels={viewer.planLabels}
                    title={th('plan.title', { home: name })}
                    dims={{ width: meters(core.x1 - core.x0), depth: meters(core.z1 - core.z0) }}
                  />
                </div>
                <p className="pl-note">{t('listing.planNote')}</p>
                <table className="pl-rooms">
                  <caption className="pl-h3">{t('listing.roomsTable')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('listing.room')}</th>
                      <th scope="col">{t('listing.size')}</th>
                      <th scope="col">{t('listing.area')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {home.rooms
                      .filter((r) => r.interior || r.covered || r.kind === 'balcon' || r.kind === 'patio')
                      .filter((r) => roomArea(r) < 60)
                      .map((r) => {
                        const [w, d] = innerSize(r);
                        return (
                          <tr key={r.id}>
                            <th scope="row">{roomName(th, r)}</th>
                            <td className="readout">{th('plan.size', { w: decimal(l, w), d: decimal(l, d) })}</td>
                            <td className="readout">{th('plan.area', { m: decimal(l, roomArea(r)) })}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </section>

              <section aria-labelledby="pl-gallery">
                <h2 id="pl-gallery" className="pl-h2">
                  {t('listing.gallery')}
                </h2>
                <ul className="pl-gallery">
                  {listing.shots.slice(1).map((s) => (
                    <li key={s}>
                      <figure>
                        {/* eslint-disable-next-line @next/next/no-img-element -- static export: pre-sized WebP renders */}
                        <img src={photoUrl(id, s)} alt={t(`listing.shots.${s}`)} width={1280} height={800} loading="lazy" decoding="async" />
                        <figcaption>{t(`listing.shots.${s}`)}</figcaption>
                      </figure>
                    </li>
                  ))}
                </ul>
                <p className="pl-note">{t('listing.galleryNote')}</p>
              </section>
            </div>

          </div>

          <section aria-labelledby="pl-others" className="pl-others">
            <h2 id="pl-others" className="pl-h2">
              {t('listing.others')}
            </h2>
            <ul>
              {others.map((o) => (
                <li key={o.id}>
                  <PortalLink locale={l} path={`${o.id}/`} className="pl-other">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export: pre-sized WebP renders */}
                    <img src={photoUrl(o.id, o.shots[0])} alt="" width={1280} height={800} loading="lazy" decoding="async" />
                    <span className="pl-other-name">{t(`listings.${o.id}.name`)}</span>
                    <span className="readout pl-other-price">{priceTexts(t, o, l).price}</span>
                  </PortalLink>
                </li>
              ))}
            </ul>
          </section>
        </main>

        <footer aria-label={ts('footer.label')} className="site-foot container-x">
          <BackToEclipse locale={l} className="btn btn-ghost btn-sm">
            {tho('back')}
          </BackToEclipse>
          <p className="label">{ts('footer.note')}</p>
        </footer>
      </div>
    </>
  );
}
