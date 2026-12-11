import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { build } from 'vite';

const option = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? fallback : Number(process.argv[at + 1]);
};
const COUNT = option('tiles', 40);
const SLOW = option('slow', 4);
const RUNS = option('runs', 10);
const root = new URL('../../../packages/core/', import.meta.url);

const dir = mkdtempSync(join(tmpdir(), 'tiles-kit-perf-'));
await build({
  configFile: false,
  logLevel: 'silent',
  build: {
    outDir: dir,
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('src/index.ts', root)),
      name: 'TilesKit',
      formats: ['iife'],
      fileName: () => 'k.js',
    },
  },
});
const js = readFileSync(join(dir, 'k.js'), 'utf8');
rmSync(dir, { recursive: true });
const css = readFileSync(new URL('css/core.css', root), 'utf8');

const SIZES = ['2x2', '2x1', '1x1', '1x2', '3x1'];
const page = (material) => {
  const tiles = Array.from(
    { length: COUNT },
    (_, i) =>
      `<div data-tile="t${i}" data-size="${SIZES[i % SIZES.length]}"${material ? ` data-mat="${material}"` : ''}><div data-in>${i}</div></div>`,
  ).join('');
  return `<!doctype html><meta charset="utf-8"><style>body{margin:0}${css}section{position:relative;isolation:isolate;padding:24px;--tk-body:#b9c6bf;--tk-gap:12px;--tk-r:24px}[data-scene]{z-index:-1;background:linear-gradient(120deg,#1d6f76,#a9553a,#6b2440)}</style><section><div data-scene></div><div data-wall>${tiles}</div></section>`;
};

const measure = `async (runs) => {
  const el = document.querySelector('[data-wall]');
  const stage = TilesKit.wall(el);
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const all = [];
  const durations = [];
  for (let run = 0; run < runs; run++) {
    await frame();
    await frame();
    const saved = stage.save();
    let moving = true;
    el.addEventListener('tk-rest', () => (moving = false), { once: true });
    let last = await frame();
    const start = last;
    stage.load({ ...saved, order: [...saved.order.slice(7), ...saved.order.slice(0, 7)].reverse() });
    while (moving) {
      const now = await frame();
      all.push(now - last);
      last = now;
    }
    durations.push(last - start);
  }
  return { all, durations, cols: stage.info().cols };
}`;

const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
const browser = await chromium.launch();
const rows = [];
for (const material of [null, 'glass', 'frost']) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const tab = await context.newPage();
  await tab.setContent(page(material));
  await tab.addScriptTag({ content: js });
  const cdp = await context.newCDPSession(tab);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
  const { all, durations, cols } = await tab.evaluate(`(${measure})(${RUNS})`);
  const sorted = [...all].sort((a, b) => a - b);
  rows.push({
    'data-mat': material ?? '—',
    frames: all.length,
    'median, ms': at(sorted, 0.5).toFixed(1),
    'p95, ms': at(sorted, 0.95).toFixed(1),
    'longest, ms': sorted.at(-1).toFixed(1),
    'motion, ms': at(
      [...durations].sort((a, b) => a - b),
      0.5,
    ).toFixed(0),
    cols,
  });
  await context.close();
}
console.log(`Chromium ${browser.version()}, tiles ${COUNT}, CPU ×${SLOW}, reorders ${RUNS}`);
console.table(rows);
await browser.close();
