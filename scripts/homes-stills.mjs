#!/usr/bin/env node
/**
 * Renders the pictures of the demo portal's listings (public/propiedades/<id>/<shot>.webp, 1280×800, and a 640 px copy),
 * the portal's hero (public/propiedades/hero.webp) with the engine's `portal` look, and the 360 tour's cover
 * (public/tour-360/poster.webp, 1600×900) with its `classic` look, all with the homes' own renderer
 * (components/homes/engine.ts). Blurred placeholders go to lib/homes/stills.json. Each listing's
 * `shots` (lib/homes/listings.ts) names its pictures: a room's picture starts from the room's viewpoint, «exterior» from
 * outside, «maqueta» is the cut-away model. Uses the preinstalled Playwright Chromium (software WebGL) and rolldown
 * (already in node_modules through Vitest). Run it again whenever a home, its scene or the engine changes:
 *   node scripts/homes-stills.mjs            (everything)
 *   node scripts/homes-stills.mjs alamos     (one listing; «hero», «poster» or «spin» for those alone)
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');
const work = mkdtempSync(join(tmpdir(), 'homes-stills-'));
const only = process.argv[2];
const { build } = await import('rolldown');

writeFileSync(
  join(work, 'entry.ts'),
  `import { createEngine } from '${root}/components/homes/engine';
   import { HOMES } from '${root}/lib/homes';
   import { LISTINGS } from '${root}/lib/homes/listings';
   import { EYE_H, coreBounds } from '${root}/lib/homes/model';

   /** Cameras that are not a room's viewpoint (or that move it). Yaw 0 looks north (−z), 90 east. */
   const OVERRIDES: Record<string, Record<string, { x: number; y?: number; z: number; yaw: number; pitch: number; fov?: number }>> = {
     aurora: {
       exterior: { x: 5.2, z: -9.4, yaw: 176, pitch: -3, fov: 56 },
       living: { x: 5.9, z: 4.6, yaw: -38, pitch: -6 },
     },
     mirador: {},
     limonero: {},
     alamos: {
       exterior: { x: 7.0, z: -13.4, yaw: 178, pitch: -5, fov: 60 },
     },
   };
   const SHOT_ROOM: Record<string, string> = { exterior: '', balcon: 'balcon', patio: 'patio', galeria: 'galeria' };

   function camFor(id: string, shot: string, aspect: number, turn = 0, elevation = 54) {
     const home = HOMES[id];
     if (shot === 'maqueta') {
       const c = coreBounds(home);
       const diag = Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
       const fov = 40;
       const half = Math.tan((fov * Math.PI) / 360);
       const dist = Math.max(diag / (2 * half), diag / (2 * half * aspect)) * 0.98;
       const az = 200 + turn, el = elevation;
       const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
       const tx = (c.x0 + c.x1) / 2, ty = 0.6, tz = (c.z0 + c.z1) / 2;
       return { cam: { x: tx - Math.sin(a) * Math.cos(e) * dist, y: ty + Math.sin(e) * dist, z: tz + Math.cos(a) * Math.cos(e) * dist, yaw: az, pitch: -el, fov }, cut: true };
     }
     const o = OVERRIDES[id]?.[shot];
     if (o) return { cam: { y: EYE_H, fov: 62, ...o }, cut: false };
     const room = SHOT_ROOM[shot] ?? shot;
     const v = home.viewpoints.find((p) => p.room === room);
     if (!v) throw new Error('No viewpoint for ' + id + '/' + shot);
     return { cam: { x: v.x, y: EYE_H, z: v.z, yaw: v.yaw, pitch: v.pitch, fov: 62 }, cut: false };
   }

   (window as any).list = () => LISTINGS.flatMap((l) => l.shots.map((s) => [l.id, s]));
   (window as any).shot = (id: string, shot: string) => {
     const c = document.querySelector('canvas')!;
     const e = createEngine(c, HOMES[id], 'portal');
     e.resize();
     const { cam, cut } = camFor(id, shot, c.clientWidth / c.clientHeight);
     e.render(cam, 1.0, { cutaway: cut });
   };
   /**
    * The card's turning model: frame k of 12, the camera 30° further round the house each time. A home between party
    * walls (the PH) would hide behind its neighbours: its camera rocks ±28° from higher up instead.
    */
   const ROCK: Record<string, { amp: number; el: number }> = { limonero: { amp: 28, el: 70 } };
   let spinEngine: ReturnType<typeof createEngine> | null = null;
   (window as any).spin = (id: string, k: number) => {
     const c = document.querySelector('canvas')!;
     if (!spinEngine) {
       spinEngine = createEngine(c, HOMES[id], 'portal');
       spinEngine.resize();
     }
     const rock = ROCK[id];
     const turn = rock ? rock.amp * Math.sin((k / 12) * 2 * Math.PI) : k * 30;
     const { cam, cut } = camFor(id, 'maqueta', c.clientWidth / c.clientHeight, turn, rock?.el);
     spinEngine.render(cam, 1.0, { cutaway: cut });
   };
   (window as any).poster = () => {
     const c = document.querySelector('canvas')!;
     const e = createEngine(c, HOMES.aurora);
     e.resize();
     e.render({ x: 5.2, y: EYE_H, z: -9.4, yaw: 176, pitch: -3, fov: 52 }, 1.0);
   };
   /** The portal's hero (public/propiedades/hero.webp): a wide, low view of a home from its garden. */
   (window as any).hero = (id: string, cam: { x: number; y: number; z: number; yaw: number; pitch: number; fov: number }) => {
     const c = document.querySelector('canvas')!;
     const e = createEngine(c, HOMES[id], 'portal');
     e.resize();
     e.render(cam, 1.0);
   };`,
);
await build({ input: join(work, 'entry.ts'), resolve: { alias: { '@': root } }, output: { file: join(work, 'bundle.js'), format: 'iife' }, logLevel: 'silent' });

const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/**
 * Each picture is also written at the `smaller` widths (`<name>-<width>.webp`, for `srcset`), and a tiny version of it goes
 * into lib/homes/stills.json as a data URI: the blurred placeholder shown while the picture loads.
 */
const placeholdersFile = join(root, 'lib/homes/stills.json');
const placeholders = existsSync(placeholdersFile) ? JSON.parse(readFileSync(placeholdersFile, 'utf8')) : {};
const SAVE = `import base64, io, json, sys
from PIL import Image
png, out, widths = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
im = Image.open(png).convert('RGB')
im.save(out, 'WEBP', quality=78, method=6)
for w in widths:
    h = round(im.height * w / im.width)
    im.resize((w, h), Image.LANCZOS).save(out.replace('.webp', f'-{w}.webp'), 'WEBP', quality=76, method=6)
tiny = im.resize((24, max(1, round(im.height * 24 / im.width))), Image.LANCZOS)
buf = io.BytesIO()
tiny.save(buf, 'WEBP', quality=40)
print('data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode())
`;

async function render(w, h, call, args, out, smaller = []) {
  writeFileSync(join(work, 'index.html'), `<!doctype html><body style="margin:0"><canvas style="width:${w}px;height:${h}px;display:block"></canvas><script src="bundle.js"></script>`);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`file://${work}/index.html`);
  await page.evaluate(([fn, a]) => window[fn](...a), [call, args]);
  if (errors.length) throw new Error(errors.join('\n'));
  const png = join(work, 'shot.png');
  await page.screenshot({ path: png });
  await page.close();
  const tiny = execFileSync('python3', ['-I', '-c', SAVE, png, out, JSON.stringify(smaller)], { encoding: 'utf8' }).trim();
  const key = out.slice(join(root, 'public').length + 1).replace(/\.webp$/, '');
  placeholders[key] = tiny;
  console.log(`Wrote ${out.slice(root.length + 1)}${smaller.length ? ` (+ ${smaller.join(', ')} px)` : ''}`);
}

/**
 * The turning model of each card (public/propiedades/<id>/spin.webp): 12 frames of 512 × 320 side by side, the camera
 * going round the cut-away house. The card steps through them with CSS (`.pp-spin`), only while the frame is seen.
 */
const SPIN_W = 512;
const SPIN_H = 320;
const STRIP = `import sys
from PIL import Image
out, frames = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert('RGB') for f in frames]
strip = Image.new('RGB', (ims[0].width * len(ims), ims[0].height))
for i, im in enumerate(ims):
    strip.paste(im, (i * im.width, 0))
strip.save(out, 'WEBP', quality=68, method=6)
`;
async function spin(id) {
  writeFileSync(join(work, 'index.html'), `<!doctype html><body style="margin:0"><canvas style="width:${SPIN_W}px;height:${SPIN_H}px;display:block"></canvas><script src="bundle.js"></script>`);
  const page = await browser.newPage({ viewport: { width: SPIN_W, height: SPIN_H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`file://${work}/index.html`);
  const frames = [];
  for (let k = 0; k < 12; k++) {
    await page.evaluate(([i, n]) => window.spin(i, n), [id, k]);
    if (errors.length) throw new Error(errors.join('\n'));
    const f = join(work, `spin-${k}.png`);
    await page.screenshot({ path: f });
    frames.push(f);
  }
  await page.close();
  const out = join(root, 'public/propiedades', id, 'spin.webp');
  execFileSync('python3', ['-I', '-c', STRIP, out, ...frames]);
  console.log(`Wrote ${out.slice(root.length + 1)} (12 frames)`);
}

const probe = await browser.newPage();
writeFileSync(join(work, 'index.html'), '<!doctype html><body><canvas></canvas><script src="bundle.js"></script>');
await probe.goto(`file://${work}/index.html`);
const shots = await probe.evaluate(() => window.list());
await probe.close();

for (const [id, shot] of shots) {
  if (only && only !== id && only !== 'poster') continue;
  if (only === 'poster' || only === 'hero' || only === 'spin') break;
  mkdirSync(join(root, 'public/propiedades', id), { recursive: true });
  await render(1280, 800, 'shot', [id, shot], join(root, 'public/propiedades', id, `${shot}.webp`), [640]);
}
for (const id of [...new Set(shots.map(([id]) => id))]) {
  if (only && only !== id && only !== 'spin') continue;
  await spin(id);
}
const HERO = process.env.HERO ? JSON.parse(process.env.HERO) : ['alamos', { x: 0.5, y: 1.4, z: -15.2, yaw: 158, pitch: -2, fov: 54 }];
if (!only || only === 'hero') {
  await render(2400, 1200, 'hero', HERO, join(root, 'public/propiedades/hero.webp'), [800, 1400]);
}
if (!only || only === 'poster' || only === 'aurora') {
  mkdirSync(join(root, 'public/tour-360'), { recursive: true });
  await render(1600, 900, 'poster', [], join(root, 'public/tour-360/poster.webp'));
}
await browser.close();
const sorted = Object.fromEntries(Object.entries(placeholders).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(placeholdersFile, JSON.stringify(sorted, null, 2) + '\n');
