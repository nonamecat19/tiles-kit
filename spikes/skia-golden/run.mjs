import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { chromium } from 'playwright-core';
import { cases } from './cases.mjs';
import { DPR, VIEW, render } from './skia.mjs';

const check = process.argv.includes('--check');
const only = process.argv.slice(2).find((a) => !a.startsWith('--'));
mkdirSync('out', { recursive: true });

function diff(a, b) {
  const n = a.width * a.height;
  const image = new PNG({ width: a.width, height: a.height });
  let sum = 0;
  let max = 0;
  let off = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const d = Math.max(
      Math.abs(a.data[i] - b.data[i]),
      Math.abs(a.data[i + 1] - b.data[i + 1]),
      Math.abs(a.data[i + 2] - b.data[i + 2]),
    );
    sum += d;
    max = Math.max(max, d);
    if (d > 3) off++;
    const v = 255 - Math.min(255, d * 10);
    image.data.set([v, v, v, 255], i);
  }
  return { mean: +(sum / n).toFixed(3), max, over3: +((off / n) * 100).toFixed(3), image };
}

const save = (name, img) => {
  const png = new PNG({ width: img.width, height: img.height });
  Buffer.from(img.data).copy(png.data);
  writeFileSync(`out/${name}.png`, PNG.sync.write(png));
};

const open = async (...args) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
    args: ['--force-color-profile=srgb', ...args],
  });
  return {
    browser,
    page: await browser.newPage({ viewport: { width: VIEW.w, height: VIEW.h }, deviceScaleFactor: DPR }),
  };
};
const software = await open();
const gpu = await open('--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist');
const results = {};
for (const c of cases) {
  if (only && !c.name.includes(only)) continue;
  const { page } = c.gpu ? gpu : software;
  const slug = c.name.replace(/[^\w]+/g, '-');
  await page.setContent(`<!doctype html><body style="margin:0;overflow:hidden;background:${c.ground}">${c.html}`);
  const web = PNG.sync.read(await page.screenshot());
  save(`${slug}.web`, web);
  const tried = Object.entries(c.draw).map(([recipe, draw]) => {
    const skia = render(c.ground, draw);
    return { recipe, skia, ...diff(web, skia) };
  });
  tried.sort((a, b) => a.mean - b.mean);
  save(`${slug}.skia`, tried[0].skia);
  save(`${slug}.diff`, tried[0].image);
  results[c.name] = {
    control: !!c.control,
    tried: tried.map(({ recipe, mean, max, over3 }) => ({ recipe, mean, max, over3 })),
  };
  console.log(c.name);
  for (const t of results[c.name].tried) console.log(`   mean ${t.mean}  max ${t.max}  >3: ${t.over3}%  ${t.recipe}`);
}
await Promise.all([software.browser.close(), gpu.browser.close()]);

if (check) {
  const golden = JSON.parse(readFileSync('golden.json', 'utf8'));
  const worse = Object.entries(results).filter(
    ([name, r]) =>
      !r.control &&
      (!golden[name] || r.tried[0].mean > golden[name].mean + 0.05 || r.tried[0].over3 > golden[name].over3 + 0.1),
  );
  worse.forEach(([name]) => console.error(`WORSE ${name}`));
  process.exit(worse.length ? 1 : 0);
} else if (!only) {
  writeFileSync(
    'golden.json',
    `${JSON.stringify(
      Object.fromEntries(
        Object.entries(results)
          .filter(([, r]) => !r.control)
          .map(([n, r]) => [n, r.tried[0]]),
      ),
      null,
      2,
    )}\n`,
  );
}
