import type { StillSet } from './data';

/**
 * A rendered picture of the portal: the right width for the screen (`srcset`) and, while it loads, its blurred
 * placeholder as the background (lib/homes/stills.json, written by scripts/homes-stills.mjs). No hooks: it works in
 * server and client components alike.
 */
export function Still({
  set,
  alt,
  sizes,
  className = '',
  eager = false,
  priority = false,
}: {
  set: StillSet;
  alt: string;
  /** Like `sizes` on an <img>: how wide the picture is drawn. */
  sizes: string;
  className?: string;
  eager?: boolean;
  /** The page's main picture (the hero): loaded first. */
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export: pre-sized WebP renders with their own srcset
    <img
      src={set.src}
      srcSet={set.srcSet}
      sizes={sizes}
      alt={alt}
      width={set.width}
      height={set.height}
      loading={eager || priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={`pp-still ${className}`}
      style={set.placeholder ? { backgroundImage: `url("${set.placeholder}")` } : undefined}
    />
  );
}
