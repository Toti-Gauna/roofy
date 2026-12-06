import type { Locale } from '@/i18n/routing';
import { PortalLink } from '@/components/SiteNav';

/** The portal's own row under the site's: its name («Eclipse» + «propiedades») and its two sections. */
export function PortalBar({
  locale,
  current,
  text,
}: {
  locale: Locale;
  current: 'all' | 'auctions' | null;
  text: { brand: string; brandSub: string; nav: string; all: string; auctions: string; demo: string };
}) {
  return (
    <div className="pt-bar">
      <div className="pt-bar-in container-x">
      <PortalLink locale={locale} className="pt-mark">
        <span className="site-mark-brand">{text.brand}</span>
        <span className="pt-mark-sub">{text.brandSub}</span>
        <span className="site-demo">{text.demo}</span>
      </PortalLink>
      <nav aria-label={text.nav}>
        <ul className="pt-bar-links">
          <li>
            <PortalLink locale={locale} className="pt-bar-link" current={current === 'all'}>
              {text.all}
            </PortalLink>
          </li>
          <li>
            <PortalLink locale={locale} path="subastas/" className="pt-bar-link" current={current === 'auctions'}>
              {text.auctions}
            </PortalLink>
          </li>
        </ul>
      </nav>
      </div>
    </div>
  );
}
