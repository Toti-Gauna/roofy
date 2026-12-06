#!/usr/bin/env node
/**
 * Measures the portal's pages (docs/portal-arte.md §8): LCP, CLS and the kilobytes of each kind, on a desktop and on a
 * Pixel 7 with a slow network (150 ms, 1.6 Mbps) and a 4× slower CPU. Uses the preinstalled Playwright Chromium.
 *   npm run build && <a static server for out/ on :4173> && node scripts/portal-perf.mjs [base url]
 * The sizes are what the server sends: a local server without compression reports the raw bytes.
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const base = process.argv[2] ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch();
const pages = ['es/propiedades/', 'es/propiedades/aurora/', 'es/propiedades/subastas/'];
const ctxs = { desk: { viewport: { width: 1440, height: 900 } }, phone: { ...devices['Pixel 7'] } };
for (const [name, opts] of Object.entries(ctxs)) {
  for (const path of pages) {
    const ctx = await browser.newContext(opts);
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    if (name === 'phone') {
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    }
    const bytes = { js: 0, img: 0, css: 0, font: 0, other: 0 };
    const types = new Map();
    cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type));
    cdp.on('Network.loadingFinished', (e) => {
      const t = types.get(e.requestId);
      const k = t === 'Script' ? 'js' : t === 'Image' ? 'img' : t === 'Stylesheet' ? 'css' : t === 'Font' ? 'font' : 'other';
      bytes[k] += e.encodedDataLength;
    });
    await p.addInitScript(() => {
      window.__lcp = 0; window.__cls = 0; window.__lcpEl = '';
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element?.className || e.element?.tagName || '') + ''; } }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await p.goto(`${base}/${path}`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1500);
    const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3), el: window.__lcpEl }));
    const kb = Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)]));
    console.log(name.padEnd(5), path.padEnd(26), `LCP ${m.lcp} ms (${m.el.slice(0, 24)})`, `CLS ${m.cls}`, `KB ${JSON.stringify(kb)}`);
    await ctx.close();
  }
}
await browser.close();
