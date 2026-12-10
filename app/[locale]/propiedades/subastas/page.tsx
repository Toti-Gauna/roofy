import type { Metadata, Viewport } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { I } from '@/components/portal/glyphs';
import { routing, localeTags, type Locale } from '@/i18n/routing';
import { PortalLink } from '@/components/SiteNav';
import { factList, still } from '@/components/portal/data';
import { Still } from '@/components/portal/Still';
import { Enter } from '@/components/portal/Enter';
import { Stamp } from '@/components/portal/Stamp';
import { LiveLot } from '@/components/portal/LiveAuction';
import { FACT_ICON } from '@/components/portal/icons';
import { PortalFooter, PortalHeader } from '@/components/portal/PortalChrome';
import { PortalLoader } from '@/components/portal/Loader';
import { portalTexts } from '@/components/portal/texts';
import { absoluteUrl } from '@/lib/env';
import { LISTINGS, formatMoney } from '@/lib/homes/listings';
import { whatsappUrl } from '@/lib/whatsapp';
import '@/components/portal/portal.css';

export const viewport: Viewport = { themeColor: '#12302A', colorScheme: 'light' };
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
 * The portal's auctions (`/<locale>/propiedades/subastas/`): how a live auction works and the listings up for auction,
 * each going to its room (`/propiedades/<id>/#subasta`). The rooms are simulated; nothing is sent.
 */
export default async function AuctionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const { t, header, footer, liveLot } = await portalTexts(locale);
  const liveText = liveLot();
  const em = (chunks: React.ReactNode) => <em>{chunks}</em>;
  const auctions = LISTINGS.filter((x) => x.auction);

  return (
    <div className="pp">
      <PortalLoader brand={header.brand} sub={header.brandSub} />
      <a href="#contenido" className="sr-only-focusable pp-skip">
        {t('skip')}
      </a>
      <PortalHeader locale={l} locales={routing.locales} path="subastas/" current="auctions" text={header} />

      <main id="contenido" tabIndex={-1}>
        <section className="pp-band pp-band-top" aria-labelledby="pa-title">
          <div className="pp-band-in pp-band-solo container-x">
            <div className="pp-band-copy">
              <p className="pp-kicker pp-kicker-light">
                <span aria-hidden className="pp-dot pp-dot-live" />
                {t('auctions.live')}
              </p>
              <h1 id="pa-title" className="pp-h2 pp-h1">
                {t.rich('auctions.title', { em })}
              </h1>
              <p className="pp-lead">{t('auctions.lead')}</p>
              <p className="pp-band-note">
                <span className="pp-demo pp-demo-light">{t('demoBadge')}</span> {t('auction.simNote')}
              </p>
            </div>
            <ol className="pp-steps" aria-label={t('auctions.steps.label')}>
              {STEPS.map((s, i) => (
                <li key={s}>
                  <span className="pp-step-n">{String(i + 1).padStart(2, '0')}</span>
                  <h2>{t(`auctions.steps.${s}.name`)}</h2>
                  <p>{t(`auctions.steps.${s}.text`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Enter as="section" aria-label={t('auctions.label')} className="container-x pp-lots">
          <ul>
            {auctions.map((x) => {
              const a = x.auction!;
              const name = t(`listings.${x.id}.name`);
              const money = (n: number) => formatMoney({ currency: a.currency, amount: n }, l);
              return (
                <li key={x.id} className="pp-lot-row" data-pp-item="rise">
                  <Still set={still(`${x.id}/${x.shots[0]}`)} alt={t('card.photoAlt', { name })} sizes="(min-width: 900px) 600px, 100vw" />
                  <div className="pp-lot-row-body">
                    <p className="pp-tags">
                      <span className="pp-pill" data-op="subasta">
                        <I.gavel aria-hidden size={13} />
                        {t('card.live')}
                      </span>
                      <span className="pp-pill pp-pill-quiet">{t(`type.${x.type}`)}</span>
                      <span className="pp-demo">{t('demoBadge')}</span>
                    </p>
                    <h2 className="pp-lot-row-title">{t(`listings.${x.id}.title`)}</h2>
                    <p className="pp-place">
                      <I.pin aria-hidden size={16} />
                      {name} · {t('place', { barrio: t(`listings.${x.id}.barrio`), city: t('city') })}
                    </p>
                    <LiveLot id={x.id} auction={a} locale={l} text={liveText} />
                    <dl className="pp-lot-figures">
                      <div>
                        <dt>{t('auction.base')}</dt>
                        <dd className="pp-price">{money(a.base)}</dd>
                      </div>
                      <div>
                        <dt>{t('auction.minNext')}</dt>
                        <dd>{t('auction.rules.increment', { amount: money(a.increment) })}</dd>
                      </div>
                    </dl>
                    <ul className="pp-card-facts">
                      {factList(t, x, true).map((f) => {
                        const Icon = FACT_ICON[f.key];
                        return (
                          <li key={f.key}>
                            <Icon aria-hidden size={15} />
                            {f.text}
                          </li>
                        );
                      })}
                    </ul>
                    <PortalLink locale={l} path={`${x.id}/`} hash="subasta" className="pp-btn pp-btn-solid">
                      {t('auctions.go')}
                      <I.arrowRight aria-hidden size={18} />
                    </PortalLink>
                  </div>
                </li>
              );
            })}
          </ul>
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
              <a href={whatsappUrl(t('agencies.message'))} target="_blank" rel="noopener noreferrer" className="pp-btn pp-btn-line">
                <I.chat aria-hidden size={18} />
                {t('agencies.whatsapp')}
              </a>
            </div>
          </div>
        </Enter>
      </main>

      <PortalFooter locale={l} text={footer} />
    </div>
  );
}
