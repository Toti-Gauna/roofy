import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { routing, localeTags, type Locale } from '@/i18n/routing';
import { BackToEclipse, DemoLink, SiteNav } from '@/components/SiteNav';
import { Tour360, type Tour360Text } from '@/components/tour360/Tour360';
import { absoluteUrl, BASE_PATH } from '@/lib/env';
import { INFO_IDS, ROOM_IDS } from '@/lib/tour360/house';
import { whatsappUrl } from '@/lib/whatsapp';
import '@/components/site/site.css';
import '@/components/site/offer.css';
import '@/components/tour360/page.css';

/** What the visitor of an agency's tour gets, in order (`tour360.gets.items.*`). */
const TOUR360_GETS = ['rooms', 'walk', 'plan', 'details', 'phone', 'link'] as const;
const SHEET = ['covered', 'bedrooms', 'baths', 'pool', 'orientation'] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'tour360Meta' });
  return {
    title: t('title'),
    description: t('description'),
    // Test publication: not indexed until the commercial launch (lote 3.9).
    robots: { index: false, follow: false },
    alternates: {
      canonical: absoluteUrl(`/${locale}/tour-360/`),
      languages: Object.fromEntries(routing.locales.map((l) => [localeTags[l], absoluteUrl(`/${l}/tour-360/`)])),
    },
  };
}

/**
 * The 360 tour demo, to sell 360 tours to agencies: Casa Aurora (a fictitious house, labelled «Demo») to walk through,
 * what the agency's buyers get, and the way to ask for it (WhatsApp, no price: none is published yet). The viewer loads
 * its renderer only when the visitor enters the house (components/tour360). Guide: docs/tour-360.md.
 */
export default async function Tour360Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'tour360' });
  const ts = await getTranslations({ locale, namespace: 'site' });
  const th = await getTranslations({ locale, namespace: 'home' });
  const tl = await getTranslations({ locale, namespace: 'languages' });
  const em = (chunks: React.ReactNode) => <em>{chunks}</em>;

  const viewer: Tour360Text = {
    label: t('viewer.label'),
    enter: t('viewer.enter'),
    loading: t('viewer.loading'),
    unsupported: t('viewer.unsupported'),
    lost: t('viewer.lost'),
    hint: t('viewer.hint'),
    hintKeys: t('viewer.hintKeys'),
    rooms: t('viewer.rooms'),
    left: t('viewer.left'),
    right: t('viewer.right'),
    zoomIn: t('viewer.zoomIn'),
    zoomOut: t('viewer.zoomOut'),
    auto: t('viewer.auto'),
    fullscreen: t('viewer.fullscreen'),
    exitFullscreen: t('viewer.exitFullscreen'),
    plan: t('viewer.plan'),
    close: t('viewer.close'),
    demoBadge: t('demoBadge'),
    coverNote: t('viewer.coverNote'),
    room: Object.fromEntries(
      ROOM_IDS.map((id) => {
        const name = t(`rooms.${id}`);
        return [id, { name, goTo: t('viewer.goTo', { room: name }), arrived: t('viewer.arrived', { room: name }), canvas: t('viewer.canvas', { room: name }) }];
      }),
    ) as Tour360Text['room'],
    info: Object.fromEntries(
      INFO_IDS.map((id) => {
        const title = t(`info.${id}.title`);
        return [id, { title, text: t(`info.${id}.text`), open: t('viewer.open', { title }) }];
      }),
    ) as Tour360Text['info'],
  };

  return (
    <>
      <a href="#contenido" className="sr-only-focusable site-skip">
        {t('skip')}
      </a>
      <div className="site theme-dark">
        <header className="tp-top container-x">
          <SiteNav
            locale={l}
            locales={routing.locales}
            page="tour360"
            text={{ languageLabel: tl('label'), lead: t('toSite'), languages: { es: tl('es'), en: tl('en'), pt: tl('pt') } }}
          />
        </header>

        <main id="contenido" tabIndex={-1}>
          <section aria-labelledby="tour-title" className="tp-hero container-x">
            <div aria-hidden className="tp-light" />
            <p className="label tp-index">
              <span className="readout">360°</span>
              <span>{t('section')}</span>
            </p>
            <h1 id="tour-title" className="display tp-title">
              {t.rich('title', { em })}
            </h1>
            <p className="tp-lead">{t('lead')}</p>

            <div className="tp-viewer">
              <Tour360 text={viewer} posterUrl={`${BASE_PATH}/tour-360/poster.webp`} />
            </div>

            <div className="tp-sheet">
              <p className="tp-sheet-name">
                <span className="site-demo">{t('demoBadge')}</span> {t('sheet.name')}
              </p>
              <ul aria-label={t('sheet.label')} className="tp-sheet-facts">
                {SHEET.map((k) => (
                  <li key={k} className="readout">
                    {t(`sheet.${k}`)}
                  </li>
                ))}
              </ul>
              <p className="tp-sheet-note">{t('demoNote')}</p>
            </div>
          </section>

          <section aria-labelledby="gets-title" className="tp-gets">
            <div className="tp-gets-grid container-x">
              <div>
                <p className="label tp-index">
                  <span className="readout">02</span>
                  <span>{t('gets.section')}</span>
                </p>
                <h2 id="gets-title" className="display tp-h2">
                  {t.rich('gets.title', { em })}
                </h2>
                <p className="tp-lead">{t('gets.lead')}</p>
              </div>
              <ol className="offer-list">
                {TOUR360_GETS.map((k, i) => (
                  <li key={k} className="offer-item">
                    <span aria-hidden className="readout offer-item-index">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="offer-item-name">{t(`gets.items.${k}.name`)}</h3>
                      <p className="offer-item-text">{t(`gets.items.${k}.text`)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section aria-labelledby="cta-title" className="tp-cta container-x">
            <h2 id="cta-title" className="display tp-h2">
              {t.rich('cta.title', { em })}
            </h2>
            <p className="tp-lead">{t('cta.text')}</p>
            <div className="tp-cta-actions">
              <a href={whatsappUrl(t('cta.message'))} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <MessageCircle aria-hidden size={18} />
                {t('cta.whatsapp')}
              </a>
              <DemoLink locale={l} className="btn btn-ghost btn-sm">
                {t('cta.demo')}
              </DemoLink>
            </div>
            <p className="label tp-cta-note">{t('cta.note')}</p>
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
