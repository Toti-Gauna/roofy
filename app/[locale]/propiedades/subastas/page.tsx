import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { routing, localeTags, type Locale } from '@/i18n/routing';
import { BackToEclipse, PortalLink, SiteNav } from '@/components/SiteNav';
import { PortalBar } from '@/components/portal/PortalBar';
import { facts, photoUrl } from '@/components/portal/data';
import { absoluteUrl } from '@/lib/env';
import { LISTINGS, formatMoney } from '@/lib/homes/listings';
import { whatsappUrl } from '@/lib/whatsapp';
import '@/components/site/site.css';
import '@/components/tour360/page.css';
import '@/components/portal/portal.css';

const STEPS = ['look', 'room', 'bid'] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'auctionsMeta' });
  return {
    title: t('title'),
    description: t('description'),
    robots: { index: false, follow: false },
    alternates: {
      canonical: absoluteUrl(`/${locale}/propiedades/subastas/`),
      languages: Object.fromEntries(routing.locales.map((l) => [localeTags[l], absoluteUrl(`/${l}/propiedades/subastas/`)])),
    },
  };
}

/**
 * The portal's auctions (`/<locale>/propiedades/subastas/`): how a live auction works and the listings that are up for
 * auction, each going to its room (`/propiedades/<id>/#subasta`). The rooms are simulated; nothing is sent.
 */
export default async function AuctionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'portal' });
  const ts = await getTranslations({ locale, namespace: 'site' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tl = await getTranslations({ locale, namespace: 'languages' });
  const em = (chunks: React.ReactNode) => <em>{chunks}</em>;
  const auctions = LISTINGS.filter((x) => x.auction);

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
              portalPath="subastas/"
              text={{ languageLabel: tl('label'), lead: t('toSite'), languages: { es: tl('es'), en: tl('en'), pt: tl('pt') } }}
            />
          </div>
          <PortalBar
            locale={l}
            current="auctions"
            text={{ brand: t('brand'), brandSub: t('brandSub'), nav: t('nav.label'), all: t('nav.all'), auctions: t('nav.auctions'), demo: t('demoBadge') }}
          />
        </header>

        <main id="contenido" tabIndex={-1}>
          <section aria-labelledby="pa-title" className="pt-hero container-x">
            <div aria-hidden className="tp-light" />
            <p className="label tp-index">
              <span className="readout">{t('auctions.live')}</span>
            </p>
            <h1 id="pa-title" className="display tp-title pt-title">
              {t.rich('auctions.title', { em })}
            </h1>
            <p className="tp-lead">{t('auctions.lead')}</p>
            <p className="pt-demo-note">
              <span className="site-demo">{t('demoBadge')}</span> {t('auction.simNote')}
            </p>

            <h2 className="pl-h3">{t('auctions.steps.label')}</h2>
            <ol className="pa-steps">
              {STEPS.map((s) => (
                <li key={s}>
                  <h3>{t(`auctions.steps.${s}.name`)}</h3>
                  <p>{t(`auctions.steps.${s}.text`)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-label={t('auctions.label')} className="container-x">
            <ul className="pa-list">
              {auctions.map((x) => {
                const a = x.auction!;
                const name = t(`listings.${x.id}.name`);
                return (
                  <li key={x.id} className="pa-item">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export: pre-sized WebP renders */}
                    <img src={photoUrl(x.id, x.shots[0])} alt={t('card.photoAlt', { name })} width={1280} height={800} loading="lazy" decoding="async" />
                    <div className="pa-item-body">
                      <p className="pl-tags">
                        <span className="pt-tag" data-op="subasta">
                          {t('card.live')}
                        </span>
                        <span className="pl-type">{t(`type.${x.type}`)}</span>
                        <span className="site-demo">{t('demoBadge')}</span>
                      </p>
                      <h2 className="pa-item-title">{t(`listings.${x.id}.title`)}</h2>
                      <p className="pa-item-place">
                        {name} · {t(`listings.${x.id}.barrio`)}
                      </p>
                      <dl className="pa-item-figures">
                        <div>
                          <dt>{t('auction.base')}</dt>
                          <dd className="readout">{formatMoney({ currency: a.currency, amount: a.base }, l)}</dd>
                        </div>
                        <div>
                          <dt>{t('auction.minNext')}</dt>
                          <dd className="readout">{t('auction.rules.increment', { amount: formatMoney({ currency: a.currency, amount: a.increment }, l) })}</dd>
                        </div>
                      </dl>
                      <ul className="pt-card-facts">
                        {facts(t, x, true).map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                      <PortalLink locale={l} path={`${x.id}/`} hash="subasta" className="btn btn-ghost btn-sm">
                        {t('auctions.go')}
                        <ArrowRight aria-hidden size={16} />
                      </PortalLink>
                    </div>
                  </li>
                );
              })}
            </ul>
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
