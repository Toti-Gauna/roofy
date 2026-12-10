/**
 * The portal's first-visit loader (docs/portal-arte.md §7 ter): the mark builds itself (the tile, the roof from its ridge,
 * the sun, and the moon sliding over it: the eclipse), then the curtain lifts and the hero opens under it. It waits for
 * what the first screen really needs (the fonts and the page's main picture), never longer than `CAP_MS`, and never less
 * than the mark's own drawing. Once per tab: the internal navigation never sees it again (sessionStorage).
 *
 * Server-rendered and hidden; a small inline script, parsed before the hero, turns it on only on the first visit and only
 * without reduced motion. Without JavaScript nothing shows. It is decorative (`aria-hidden`): the page is all there, under it.
 */

/** The longest the loader holds the page (plan §4.2). */
const CAP_MS = 1200;
/** The mark's drawing: the curtain never lifts before it is done. */
const MIN_MS = 780;
/** The curtain's exit (portal.css, `pp-loader-out`). */
const OUT_MS = 560;

const SCRIPT = `(function(){var el=document.currentScript&&document.currentScript.previousElementSibling;if(!el)return;try{if(sessionStorage.getItem('pp:visto'))return;sessionStorage.setItem('pp:visto','1')}catch(e){return}if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;el.setAttribute('data-on','');var t0=performance.now(),gone=false;function lift(){if(gone)return;gone=true;setTimeout(function(){el.setAttribute('data-on','out');setTimeout(function(){el.removeAttribute('data-on')},${OUT_MS})},Math.max(0,${MIN_MS}-(performance.now()-t0)))}setTimeout(lift,${CAP_MS});function ready(){var waits=[];if(document.fonts&&document.fonts.ready)waits.push(document.fonts.ready);var img=document.querySelector('.pp img[fetchpriority="high"]');if(img&&!img.complete)waits.push(new Promise(function(r){img.addEventListener('load',r);img.addEventListener('error',r)}));Promise.all(waits).then(lift,lift)}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready()})();`;

export function PortalLoader({ brand, sub }: { brand: string; sub: string }) {
  return (
    <>
      {/* The script sets `data-on` before hydration: React leaves it alone. */}
      <div className="pp-loader" aria-hidden suppressHydrationWarning>
        <div className="pp-loader-in">
          <svg viewBox="0 0 32 32" className="pp-loader-mark">
            <rect className="pp-ld-tile" width="32" height="32" rx="9" fill="currentColor" />
            <circle className="pp-ld-sun" cx="16" cy="19" r="6.2" fill="#F7F4EE" />
            <circle className="pp-ld-moon" cx="18.4" cy="17.6" r="5.2" fill="currentColor" />
            <path className="pp-ld-roof pp-ld-roof-l" d="M16 6.8 6.5 14.2" fill="none" stroke="#F7F4EE" strokeWidth="2" strokeLinecap="round" />
            <path className="pp-ld-roof pp-ld-roof-r" d="M16 6.8l9.5 7.4" fill="none" stroke="#F7F4EE" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="pp-loader-words">
            <span className="pp-logo-brand">{brand}</span>
            <span className="pp-logo-sub">{sub}</span>
          </span>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
    </>
  );
}
