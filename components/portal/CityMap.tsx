import type { CSSProperties, ReactNode } from "react";
import { Enter } from "./Enter";

export interface MapPin {
  id: string;
  x: number;
  y: number;
  /** The chip's text: the price. */
  label: string;
  /** Its accessible name: «Casa Aurora: USD 285.000». */
  name: string;
  /** Where the pin goes; without it, the pin only marks the place. */
  href?: string;
  active?: boolean;
}

/** The street grid, once: thin streets every block, rotated a little. */
const STREETS = (() => {
  const d: string[] = [];
  for (let x = -200; x <= 1200; x += 58) d.push(`M${x} -200V840`);
  for (let y = -200; y <= 840; y += 46) d.push(`M-200 ${y}H1200`);
  return d.join("");
})();

/**
 * The portal's illustrated map: a fictitious city («Lumen») with its river, a park, avenues and the four neighborhoods,
 * drawn once in SVG; the listings are HTML pins over it (links, so the keyboard reaches them). Says it is illustrative.
 */
export function CityMap({
  pins,
  barrios,
  text,
  onPin,
  className = "",
  focus,
  children,
}: {
  pins: MapPin[];
  barrios: { x: number; y: number; name: string }[];
  text: { label: string; note: string; river: string; park: string };
  onPin?: (id: string | null) => void;
  className?: string;
  /** The point to keep in view when the box crops the map (map units, 1000 × 640); the middle by default. */
  focus?: [number, number];
  children?: ReactNode;
}) {
  const style = focus
    ? ({ "--fx": focus[0] / 1000, "--fy": focus[1] / 640 } as CSSProperties)
    : undefined;
  return (
    <Enter as="figure" className={`pp-map ${className}`} aria-label={text.label}>
      <div className="pp-map-canvas" style={style}>
        {/* The drawing and its pins share one layer, sized to cover the box, so a pin always sits on its spot. */}
        <div className="pp-map-stage">
          <svg viewBox="0 0 1000 640" aria-hidden className="pp-map-svg">
            <g>
              <rect width="1000" height="640" className="pp-map-land" />
              <g transform="rotate(-9 500 320)">
                <path d={STREETS} className="pp-map-street" />
              </g>
              {/* Blocks a little darker in the old town (Villa Naranjos) and the port. */}
              <path
                d="M430 250h220v170H430z"
                className="pp-map-dense"
                transform="rotate(-9 540 335)"
              />
              <path
                d="M660 150h200v120H660z"
                className="pp-map-dense"
                transform="rotate(-9 760 210)"
              />
              {/* Parks. */}
              <path
                d="M372 404c40-34 130-44 188-18 44 20 52 64 18 90-46 34-150 40-200 10-34-20-36-58-6-82Z"
                className="pp-map-park"
              />
              <path
                d="M80 120c50-40 170-50 230-10 40 28 30 92-20 118-60 30-170 22-210-14-30-28-30-66 0-94Z"
                className="pp-map-green"
              />
              <path
                d="M250 520c40-20 120-18 160 6 30 18 22 56-14 70-50 18-120 12-150-10-22-18-20-50 4-66Z"
                className="pp-map-green"
              />
              {/* Avenues. */}
              <path
                d="M-20 560C220 500 430 420 620 330S900 180 1020 150"
                className="pp-map-avenue"
              />
              <path
                d="M120 -20C180 160 260 330 330 660"
                className="pp-map-avenue"
              />
              <path
                d="M-20 300C200 290 420 300 640 320s300 60 400 90"
                className="pp-map-avenue pp-map-avenue-thin"
              />
              {/* The river, along the north-east. */}
              <path
                d="M520 -40C600 40 700 70 800 92s170 60 230 150"
                className="pp-map-river"
              />
              <path
                d="M520 -40C600 40 700 70 800 92s170 60 230 150"
                className="pp-map-river-edge"
              />
              <text
                x="868"
                y="70"
                className="pp-map-water-label"
                transform="rotate(18 868 70)"
              >
                {text.river}
              </text>
              <text x="470" y="446" className="pp-map-park-label">
                {text.park}
              </text>
              {barrios.map((b) => (
                <text key={b.name} x={b.x} y={b.y} className="pp-map-barrio">
                  {b.name}
                </text>
              ))}
            </g>
          </svg>
          <ul className="pp-map-pins">
            {pins.map((p) => (
              <li
                key={p.id}
                data-pp-item="drop"
                style={{ left: `${p.x / 10}%`, top: `${(p.y / 640) * 100}%` }}
              >
                {p.href ? (
                  <a
                    href={p.href}
                    className="pp-map-pin"
                    data-active={p.active ? "true" : undefined}
                    aria-label={p.name}
                    onPointerEnter={() => onPin?.(p.id)}
                    onPointerLeave={() => onPin?.(null)}
                    onFocus={() => onPin?.(p.id)}
                    onBlur={() => onPin?.(null)}
                  >
                    {p.label}
                  </a>
                ) : (
                  <span
                    className="pp-map-pin"
                    data-active={p.active ? "true" : undefined}
                  >
                    <span className="sr-only">{p.name}</span>
                    <span aria-hidden>{p.label}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
        {children}
      </div>
      <figcaption className="pp-map-note">{text.note}</figcaption>
    </Enter>
  );
}
