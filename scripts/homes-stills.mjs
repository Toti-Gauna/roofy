#!/usr/bin/env node
/**
 * Renders the pictures of the demo portal's listings (public/propiedades/<id>/<shot>.webp, 1280×800) and the 360 tour's
 * cover (public/tour-360/poster.webp, 1600×900) with the homes' own renderer (components/homes/engine.ts). Each listing's
 * `shots` (lib/homes/listings.ts) names its pictures: a room's picture starts from the room's viewpoint, «exterior» from
 * outside, «maqueta» is the cut-away model. Uses the preinstalled Playwright Chromium (software WebGL) and rolldown
 * (already in node_modules through Vitest). Run it again whenever a home, its scene or the engine changes:
 *   node scripts/homes-stills.mjs            (everything)
 *   node scripts/homes-stills.mjs alamos     (one listing; «hero» or «poster» for those two)
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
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

   function camFor(id: string, shot: string, aspect: number) {
     const home = HOMES[id];
     if (shot === 'maqueta') {
       const c = coreBounds(home);
       const diag = Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
       const fov = 40;
       const half = Math.tan((fov * Math.PI) / 360);
       const dist = Math.max(diag / (2 * half), diag / (2 * half * aspect)) * 0.98;
       const az = 200, el = 54;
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
     const e = createEngine(c, HOMES[id]);
     e.resize();
     const { cam, cut } = camFor(id, shot, c.clientWidth / c.clientHeight);
     e.render(cam, 1.0, { cutaway: cut });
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
     const e = createEngine(c, HOMES[id]);
     e.resize();
     e.render(cam, 1.0);
   };`,
);
await build({ input: join(work, 'entry.ts'), resolve: { alias: { '@': root } }, output: { file: join(work, 'bundle.js'), format: 'iife' }, logLevel: 'silent' });

const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/** The hero only: a warmer, calmer grade (less saturated grass and sky), to sit under ivory type. */
const GRADE = `from PIL import ImageEnhance, Image
def grade(im):
    im = ImageEnhance.Color(im).enhance(0.78)
    im = ImageEnhance.Contrast(im).enhance(1.04)
    warm = Image.new('RGB', im.size, (236, 214, 178))
    return Image.blend(im, warm, 0.08)
`;

async function render(w, h, call, args, out, graded = false) {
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
  const open = `Image.open(${JSON.stringify(png)}).convert('RGB')`;
  execFileSync('python3', ['-I', '-c', `${GRADE}\n${graded ? `grade(${open})` : open}.save(${JSON.stringify(out)}, 'WEBP', quality=78, method=6)`]);
  console.log(`Wrote ${out.slice(root.length + 1)}`);
}

const probe = await browser.newPage();
writeFileSync(join(work, 'index.html'), '<!doctype html><body><canvas></canvas><script src="bundle.js"></script>');
await probe.goto(`file://${work}/index.html`);
const shots = await probe.evaluate(() => window.list());
await probe.close();

for (const [id, shot] of shots) {
  if (only && only !== id && only !== 'poster') continue;
  if (only === 'poster' || only === 'hero') break;
  mkdirSync(join(root, 'public/propiedades', id), { recursive: true });
  await render(1280, 800, 'shot', [id, shot], join(root, 'public/propiedades', id, `${shot}.webp`));
}
const HERO = process.env.HERO ? JSON.parse(process.env.HERO) : ['alamos', { x: 0.5, y: 1.4, z: -15.2, yaw: 158, pitch: -2, fov: 54 }];
if (!only || only === 'hero') {
  await render(2400, 1200, 'hero', HERO, join(root, 'public/propiedades/hero.webp'), true);
}
if (!only || only === 'poster' || only === 'aurora') {
  mkdirSync(join(root, 'public/tour-360'), { recursive: true });
  await render(1600, 900, 'poster', [], join(root, 'public/tour-360/poster.webp'));
}
await browser.close();
