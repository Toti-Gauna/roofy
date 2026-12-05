#!/usr/bin/env node
/**
 * Renders the 360 tour's cover (public/tour-360/poster.webp) with the tour's own renderer: the patio, looking at the house.
 * Uses the preinstalled Playwright Chromium (software WebGL) and rolldown (already in node_modules through Vitest).
 * Run it again whenever the house (lib/tour360/house.ts, components/tour360/scene.ts) or the engine changes:
 *   node scripts/tour360-poster.mjs
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');
const work = mkdtempSync(join(tmpdir(), 'tour360-poster-'));
const { build } = await import('rolldown');

writeFileSync(
  join(work, 'entry.ts'),
  `import { createEngine } from '${root}/components/tour360/engine';
   import { EYE_H } from '${root}/lib/tour360/house';
   const e = createEngine(document.querySelector('canvas'));
   e.resize();
   e.render({ x: 5.2, y: EYE_H, z: -9.4, yaw: 176, pitch: -3, fov: 52 }, 1.0);`,
);
await build({ input: join(work, 'entry.ts'), resolve: { alias: { '@': root } }, output: { file: join(work, 'bundle.js'), format: 'iife' }, logLevel: 'silent' });
writeFileSync(join(work, 'index.html'), '<!doctype html><body style="margin:0"><canvas style="width:1600px;height:900px;display:block"></canvas><script src="bundle.js"></script>');

const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await page.goto(`file://${work}/index.html`);
const png = join(work, 'poster.png');
await page.screenshot({ path: png });
await browser.close();

const out = join(root, 'public/tour-360/poster.webp');
mkdirSync(join(root, 'public/tour-360'), { recursive: true });
execFileSync('python3', ['-I', '-c', `from PIL import Image; Image.open(${JSON.stringify(png)}).convert('RGB').save(${JSON.stringify(out)}, 'WEBP', quality=80, method=6)`]);
console.log(`Wrote ${out}`);
