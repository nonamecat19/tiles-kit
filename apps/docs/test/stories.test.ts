import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import type { BrowserContext } from 'playwright-core';

interface Entry {
  id: string;
  type: 'story' | 'docs';
  title: string;
  name: string;
}

interface Finish {
  event: string;
  data: unknown;
}

const { values: options } = parseArgs({
  options: {
    only: { type: 'string' },
    width: { type: 'string', default: '390,1280' },
    mode: { type: 'string' },
    shots: { type: 'string' },
    jobs: { type: 'string', default: '8' },
  },
});

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
if (!existsSync(join(dist, 'index.json'))) {
  console.error('dist/index.json not found. Run pnpm build first.');
  process.exit(1);
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = createServer((request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname));
  const file = join(dist, path.endsWith('/') ? `${path}index.html` : path);
  try {
    if (!file.startsWith(dist)) throw new Error('outside');
    const body = readFileSync(file);
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

const index = JSON.parse(readFileSync(join(dist, 'index.json'), 'utf8')) as { entries: Record<string, Entry> };
const entries = Object.values(index.entries).filter(
  (e) => !options.only || `${e.id} ${e.title} ${e.name}`.includes(options.only),
);
const modes = options.mode ? [options.mode] : ['light', 'dark'];
const widths = options.width.split(',').map(Number);
const work = entries.flatMap((entry) => modes.flatMap((mode) => widths.map((width) => ({ entry, mode, width }))));
if (options.shots) mkdirSync(options.shots, { recursive: true });

async function visit(context: BrowserContext, entry: Entry, mode: string, width: number): Promise<string[]> {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 900 });
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(`console: ${message.text()}`));
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(origin))
      problems.push(`external request: ${request.url()}`);
  });
  try {
    await page.goto(
      `${origin}/iframe.html?id=${encodeURIComponent(entry.id)}&viewMode=${entry.type}&globals=mode:${mode}`,
    );
    const finish = await page.waitForFunction(() => (window as unknown as { finished?: Finish }).finished, undefined, {
      timeout: 25_000,
    });
    const { event, data } = (await finish.jsonValue()) as Finish;
    if (event === 'storyFinished') {
      const { status, reporters } = data as {
        status: string;
        reporters: { type: string; result?: { violations?: Violation[] } }[];
      };
      if (status === 'error') problems.push('play or render failed');
      for (const { type, result } of reporters) {
        if (type !== 'a11y') continue;
        for (const v of result?.violations ?? []) {
          if (v.impact !== 'serious' && v.impact !== 'critical') continue;
          problems.push(
            `a11y ${v.id}: ${v.nodes
              .map((n) => `${n.target.join(' ')} ${n.any?.[0]?.message ?? ''}`)
              .slice(0, 3)
              .join('; ')}`,
          );
        }
      }
    } else if (event !== 'docsRendered') {
      problems.push(`${event}: ${JSON.stringify(data).slice(0, 600)}`);
    }
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    if (entry.type === 'docs') {
      await page.waitForFunction(
        () =>
          [...document.querySelectorAll('.sb-loader')].every((el) => !el.getClientRects().length) &&
          [...document.querySelectorAll('.sb-story [data-name]')].every((el) => el.childNodes.length),
        undefined,
        { timeout: 15_000 },
      );
      await page.waitForFunction(
        () => {
          const store = window as unknown as { widths?: { last: string; still: number } };
          const { scrollWidth, clientWidth, scrollHeight } = document.documentElement;
          const now = [scrollWidth, clientWidth, scrollHeight].join();
          const { last, still } = store.widths ?? { last: '', still: 0 };
          store.widths = { last: now, still: now === last ? still + 1 : 0 };
          return store.widths.still >= 10;
        },
        undefined,
        { polling: 'raf', timeout: 15_000 },
      );
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (wide > 1) problems.push(`the page is ${wide} px wider than the window`);
    if (options.shots)
      await page.screenshot({ path: join(options.shots, `${entry.id}-${mode}-${width}.png`), fullPage: true });
  } catch (error) {
    problems.push((error as Error).message.split('\n')[0]!);
  } finally {
    await page.close();
  }
  return problems;
}

interface Violation {
  id: string;
  impact: string;
  nodes: { target: string[]; any?: { message: string }[] }[];
}

const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: 'no-preference' });
await context.addInitScript(() => {
  const store = window as unknown as {
    finished?: Finish;
    __STORYBOOK_ADDONS_CHANNEL__?: { on(name: string, run: (data: unknown) => void): void };
  };
  let channel: typeof store.__STORYBOOK_ADDONS_CHANNEL__;
  Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', {
    configurable: true,
    get: () => channel,
    set(next: typeof channel) {
      channel = next;
      for (const event of ['storyFinished', 'docsRendered', 'storyMissing', 'storyErrored', 'storyThrewException']) {
        next?.on(event, (data) => (store.finished ??= { event, data: data instanceof Error ? data.message : data }));
      }
    },
  });
});

let failed = 0;
let next = 0;
await Promise.all(
  Array.from({ length: Number(options.jobs) }, async () => {
    for (let job = work[next++]; job; job = work[next++]) {
      const problems = await visit(context, job.entry, job.mode, job.width);
      if (!problems.length) continue;
      failed++;
      console.error(`✗ ${job.entry.title} / ${job.entry.name} [${job.mode}, ${job.width}] ${job.entry.id}`);
      for (const problem of new Set(problems)) console.error(`    ${problem.slice(0, 900)}`);
    }
  }),
);
await browser.close();
server.close();
console.log(`${work.length - failed} of ${work.length} pages passed without errors, width ${widths.join(' and ')} px`);
process.exitCode = failed || !work.length ? 1 : 0;
