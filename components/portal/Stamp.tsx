/**
 * The agencies' seal: the portal's mark inside a ring of words, stamped on the card when it comes in (portal.css,
 * `data-pp-item="stamp"`). Decorative: what it says is written in the card. One per page (its path's id).
 */
export function Stamp({ text }: { text: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="pp-stamp" data-pp-item="stamp">
      <circle cx="50" cy="50" r="48" className="pp-stamp-ring" />
      <circle cx="50" cy="50" r="31" className="pp-stamp-inner" />
      <path id="pp-stamp-path" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" fill="none" />
      <text>
        <textPath href="#pp-stamp-path" textLength="232" lengthAdjust="spacing">
          {text}
        </textPath>
      </text>
      <g className="pp-stamp-mark" transform="translate(37 37) scale(0.8125)">
        <rect width="32" height="32" rx="9" fill="currentColor" />
        <circle cx="16" cy="19" r="6.2" fill="#F7F4EE" />
        <circle cx="18.4" cy="17.6" r="5.2" fill="currentColor" />
        <path d="M6.5 14.2 16 6.8l9.5 7.4" fill="none" stroke="#F7F4EE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
