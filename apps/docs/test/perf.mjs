import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, firefox } from 'playwright-core';
import { build, runnerImport } from 'vite';

const HELP = `node apps/docs/test/perf.mjs [options]

  --themes a,b     theme names and bare materials (none, glass, frost, smoke)
  --all            none, glass and every theme
  --mode light     light or dark
  --tiles 14       tiles on the wall
  --runs 1         repeats of every motion
  --browsers a,b   chromium, firefox
  --firefox path   drive this Firefox-family binary instead of Playwright's Firefox
  --slow 4         CPU throttling, Chromium only
  --help`;

const { values: options } = parseArgs({
  options: {
    themes: { type: 'string', default: 'none,glass,pearl,noon,keys,porcelain' },
    all: { type: 'boolean', default: false },
    mode: { type: 'string', default: 'light' },
    tiles: { type: 'string', default: '14' },
    runs: { type: 'string', default: '1' },
    browsers: { type: 'string', default: 'chromium,firefox' },
    firefox: { type: 'string' },
    slow: { type: 'string', default: '4' },
    help: { type: 'boolean', default: false },
  },
});
if (options.help) {
  console.log(HELP);
  process.exit();
}

const usage = (text) => {
  console.error(`${text}\n\n${HELP}`);
  process.exit(2);
};
const number = (name, least, whole = true) => {
  const value = Number(options[name]);
  if (!(value >= least) || !Number.isFinite(value) || (whole && !Number.isInteger(value)))
    usage(`--${name} must be a ${whole ? 'whole ' : ''}number from ${least}`);
  return value;
};
const list = (text) => text.split(',').filter(Boolean);

const TILES = number('tiles', 2);
const RUNS = number('runs', 1);
const SLOW = number('slow', 1, false);
const MODE = options.mode;
const BROWSERS = list(options.browsers);
const VIEWPORT = { width: 1440, height: 1000 };
const STEPS = 40;
const CASE_LIMIT = 30000 + RUNS * 30000;
const START_LIMIT = 30000;
const MATERIALS = ['none', 'glass', 'frost', 'smoke'];
const EMPTY_TICK = 0.2;
const SIZES = [
  [6, 3],
  [2, 1],
  [2, 3],
  [1, 1],
  [4, 3],
  [5, 2],
  [1, 1],
  [3, 2],
  [4, 3],
  [1, 1],
  [3, 2],
  [5, 3],
  [4, 2],
  [3, 1],
];
const TONES = ['a', 'b', 'c', 'd'];
const PREFS = {
  'layout.frame_rate': 0,
  'privacy.reduceTimerPrecision': false,
  'ui.prefersReducedMotion': 0,
};
const PROFILE_PREFS = {
  ...PREFS,
  'app.update.enabled': false,
  'browser.aboutwelcome.enabled': false,
  'browser.shell.checkDefaultBrowser': false,
  'datareporting.policy.dataSubmissionEnabled': false,
  'toolkit.telemetry.reportingpolicy.firstRun': false,
  'zen.welcome-screen.seen': true,
};

if (!['light', 'dark'].includes(MODE)) usage('--mode must be light or dark');
if (!BROWSERS.length || BROWSERS.some((name) => !['chromium', 'firefox'].includes(name)))
  usage('--browsers takes chromium and firefox');

const cleanups = [];
let closing = null;
const defer = (run) => {
  cleanups.push(run);
  return async () => {
    const at = cleanups.indexOf(run);
    if (at < 0) return;
    cleanups.splice(at, 1);
    await run();
  };
};
const closeAll = () =>
  (closing ??= (async () => {
    while (cleanups.length) {
      try {
        await cleanups.pop()();
      } catch (error) {
        console.error(`Cleanup failed: ${error.message}`);
        process.exitCode = 1;
      }
    }
  })());
for (const [signal, code] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
  ['SIGHUP', 129],
])
  process.on(signal, () => closeAll().then(() => process.exit(code)));

const within = (promise, ms, what) => {
  let timer;
  const late = new Promise((_, no) => {
    timer = setTimeout(() => no(new Error(`${what} took longer than ${ms / 1000} s`)), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

const client = () => {
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  const el = document.querySelector('[data-wall]');
  const box = el.parentElement;
  const stage = TilesKit.wall(el);

  const quiet = async () => {
    const started = performance.now();
    let last = started;
    const seen = new MutationObserver(() => (last = performance.now()));
    seen.observe(el, { subtree: true, attributes: true });
    while (performance.now() - last < 200) {
      if (performance.now() - started > 8000) throw new Error('The wall never came to rest');
      await frame();
    }
    seen.disconnect();
  };

  const reorder = async (samples) => {
    const saved = stage.save();
    let moving = true;
    el.addEventListener('tk-rest', () => (moving = false), { once: true });
    const start = await frame();
    let last = start;
    stage.load({ ...saved, order: [...saved.order].reverse() });
    while (moving) {
      const now = await frame();
      samples.push(now - last);
      last = now;
      if (now - start > 8000) throw new Error('The reorder never came to rest');
    }
    return last - start;
  };

  const hover = async (samples, steps) => {
    const area = el.getBoundingClientRect();
    const height = Math.min(area.height, innerHeight - area.top);
    let last = await frame();
    for (let i = 0; i < steps; i++) {
      const clientX = area.left + (area.width * (i + 0.5)) / steps;
      const clientY = area.top + (height * (i + 0.5)) / steps;
      const target = document.elementFromPoint(clientX, clientY) ?? el;
      target.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX, clientY }));
      const now = await frame();
      samples.push(now - last);
      last = now;
    }
    el.dispatchEvent(new PointerEvent('pointerleave'));
  };

  const resize = async (samples, steps, cols) => {
    const width = box.clientWidth;
    let layouts = 0;
    const count = () => {
      layouts++;
      cols.add(stage.info().cols);
    };
    el.addEventListener('tk-layout', count);
    let last = await frame();
    for (let i = 0; i < steps; i++) {
      box.style.width = `${width - 1 - 2 * Math.min(i, steps - i)}px`;
      const now = await frame();
      samples.push(now - last);
      last = now;
    }
    box.style.width = '';
    el.removeEventListener('tk-layout', count);
    if (!layouts) throw new Error('The wall did not follow its container');
  };

  window.measure = async (runs, steps) => {
    const out = { reorder: [], hover: [], resize: [], durations: [], cols: [] };
    const cols = new Set([stage.info().cols]);
    await quiet();
    for (let run = 0; run < runs; run++) {
      out.durations.push(await reorder(out.reorder));
      await hover(out.hover, steps);
      await quiet();
      await resize(out.resize, steps, cols);
      await quiet();
    }
    const gl = document.createElement('canvas').getContext('webgl');
    return { ...out, cols: [...cols], renderer: gl ? gl.getParameter(gl.RENDERER) : 'no WebGL' };
  };
};

const load = async () => {
  const core = new URL('../../../packages/core/', import.meta.url);
  const [out, themes] = await Promise.all([
    build({
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        target: 'es2022',
        lib: { entry: fileURLToPath(new URL('src/index.ts', core)), name: 'TilesKit', formats: ['iife'] },
      },
    }),
    runnerImport(fileURLToPath(new URL('../../../packages/themes/src/index.ts', import.meta.url)), {
      configFile: false,
      logLevel: 'silent',
    }),
  ]);
  const { baseCss, presets, themeToCss } = themes.module;
  return {
    js: [out].flat()[0].output[0].code,
    css: readFileSync(new URL('css/core.css', core), 'utf8') + baseCss(),
    presets,
    themeToCss,
  };
};

const pageOf = (name, { css, presets, themeToCss }) => {
  const bare = MATERIALS.includes(name);
  const tiles = Array.from({ length: TILES }, (_, i) => {
    const [w, h] = SIZES[i % SIZES.length];
    const material = bare && name !== 'none' ? ` data-mat="${name}"` : '';
    return `<div data-tile="t${i}" data-w="${w}" data-h="${h}" data-tone="${TONES[i % TONES.length]}"${material}><div data-in>${i}</div></div>`;
  }).join('');
  const look = bare
    ? 'section{--tk-body:#b9c6bf;--tk-gap:12px;--tk-r:24px}[data-scene]{position:absolute;inset:0;z-index:-1;background:linear-gradient(120deg,#1d6f76,#a9553a,#6b2440)}'
    : `${themeToCss(presets[name])}section{background:var(--tk-ground);color:var(--tk-ink0);font:var(--tk-font-weight) var(--tk-font-size)/1.3 var(--tk-font)}`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${name}</title><link rel="icon" href="data:,"><style>${css}body{margin:0;overflow-y:scroll}section{box-sizing:border-box;position:relative;isolation:isolate;min-height:100vh;padding:24px}${look}</style><section${bare ? '' : ` data-theme="${name}"`} data-mode="${MODE}">${bare ? '<div data-scene></div>' : ''}<div data-wall>${tiles}</div></section><script src="/kit.js"></script><script>(${client})()</script></html>`;
};

const serve = async (kit) => {
  const server = createServer((request, response) => {
    const name = request.url.slice(1);
    const script = name === 'kit.js';
    response.setHeader('content-type', script ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8');
    response.end(script ? kit.js : pageOf(name, kit));
  });
  defer(() => {
    server.closeAllConnections();
    return new Promise((done) => server.close(done));
  });
  await new Promise((ok, no) => server.once('error', no).listen(0, '127.0.0.1', ok));
  return `http://127.0.0.1:${server.address().port}/`;
};

const viaPlaywright = async (type, settings, prepare = async () => {}) => {
  const launching = type.launch({ handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false, ...settings });
  const close = defer(async () => (await launching.catch(() => null))?.close());
  let browser;
  try {
    browser = await launching;
  } catch (error) {
    await close();
    if (error.message.includes("Executable doesn't exist")) return null;
    throw error;
  }
  return {
    title: `${type.name() === 'chromium' ? 'Chromium' : 'Playwright Firefox'} ${browser.version()}`,
    async run(url, expression) {
      const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: 'no-preference' });
      try {
        const page = await context.newPage();
        await page.goto(url);
        await prepare(context, page);
        return await page.evaluate(expression);
      } finally {
        await context.close();
      }
    },
    close,
  };
};

const viaBidi = async (binary) => {
  const profile = mkdtempSync(join(tmpdir(), 'tiles-kit-perf-'));
  let child = null;
  let exited = Promise.resolve();
  let socket = null;
  const close = defer(async () => {
    socket?.close();
    if (child?.pid) {
      const kill = (signal) => {
        try {
          process.kill(-child.pid, signal);
        } catch (error) {
          if (error.code !== 'ESRCH') throw error;
        }
      };
      kill('SIGTERM');
      await within(exited, 5000, 'Closing Firefox').catch(() => {});
      kill('SIGKILL');
      await exited;
    }
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  });
  const prefs = Object.entries(PROFILE_PREFS).map(([name, value]) => `user_pref("${name}",${JSON.stringify(value)});`);
  writeFileSync(join(profile, 'user.js'), `${prefs.join('\n')}\n`);
  child = spawn(
    binary,
    ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', '0', 'about:blank'],
    { detached: true, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, MOZ_CRASHREPORTER_DISABLE: '1' } },
  );
  exited = new Promise((done) => child.once('exit', done).once('error', done));
  const address = await within(
    new Promise((ok, no) => {
      let log = '';
      child.stderr.on('data', (part) => {
        log = (log + part).slice(-4000);
        const found = log.match(/WebDriver BiDi listening on (ws:\/\/\S+)\s/);
        if (found) ok(found[1]);
      });
      child.once('error', no);
      child.once('exit', (code) => no(new Error(`${binary} exited with ${code} before it was ready\n${log}`)));
    }),
    START_LIMIT,
    `Starting ${binary}`,
  );
  socket = new WebSocket(`${address}/session`);
  const waiting = new Map();
  await within(
    new Promise((ok, no) => {
      socket.addEventListener('open', ok, { once: true });
      socket.addEventListener('error', () => no(new Error(`No WebDriver BiDi connection to ${binary}`)), {
        once: true,
      });
    }),
    START_LIMIT,
    'The WebDriver BiDi connection',
  );
  socket.addEventListener('message', ({ data }) => {
    const answer = JSON.parse(data);
    const call = waiting.get(answer.id);
    if (!call) return;
    waiting.delete(answer.id);
    if (answer.type === 'error') call.no(new Error(answer.message));
    else call.ok(answer.result);
  });
  socket.addEventListener('close', () => {
    for (const call of waiting.values()) call.no(new Error('The browser closed the connection'));
    waiting.clear();
  });
  let calls = 0;
  const send = (method, params) =>
    new Promise((ok, no) => {
      if (socket.readyState !== WebSocket.OPEN) return no(new Error('The browser closed the connection'));
      waiting.set(++calls, { ok, no });
      socket.send(JSON.stringify({ id: calls, method, params }));
    });
  const { capabilities } = await within(send('session.new', { capabilities: {} }), START_LIMIT, 'The session');
  return {
    title: `${capabilities.browserName} ${capabilities.browserVersion} (${binary})`,
    async run(url, expression) {
      const { context } = await send('browsingContext.create', { type: 'tab' });
      try {
        await send('browsingContext.setViewport', { context, viewport: VIEWPORT, devicePixelRatio: 1 });
        await send('browsingContext.navigate', { context, url, wait: 'complete' });
        const answer = await send('script.evaluate', {
          expression: `(async () => JSON.stringify(await ${expression}))()`,
          awaitPromise: true,
          target: { context },
        });
        if (answer.type === 'exception') throw new Error(answer.exceptionDetails.text);
        return JSON.parse(answer.result.value);
      } finally {
        await send('browsingContext.close', { context }).catch(() => {});
      }
    },
    close,
  };
};

const openers = {
  chromium: async () => ({
    browser: await viaPlaywright(chromium, {}, async (context, page) => {
      const session = await context.newCDPSession(page);
      await session.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
    }),
    label: `frames capped by the display rate, CPU throttled ×${SLOW} (Chromium only)`,
    missing: "Chromium skipped: Playwright's Chromium is not installed",
  }),
  firefox: async () => ({
    browser: await (options.firefox ? viaBidi(options.firefox) : viaPlaywright(firefox, { firefoxUserPrefs: PREFS })),
    label: 'frames UNCAPPED (layout.frame_rate 0), no CPU throttling',
    missing:
      "Firefox skipped: Playwright's Firefox is not installed; pass --firefox /path/to/binary to use another Firefox-family browser",
  }),
};

const at = (samples, q) => {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
};
const spread = (samples) =>
  samples.length === 0 ? 'nothing painted' : [0.5, 0.95, 1].map((q) => at(samples, q).toFixed(1)).join(' / ');

const main = async () => {
  const started = performance.now();
  const kit = await load();
  const names = options.all ? ['none', 'glass', ...Object.keys(kit.presets)] : [...new Set(list(options.themes))];
  const unknown = names.filter((name) => !MATERIALS.includes(name) && !Object.hasOwn(kit.presets, name));
  if (!names.length || unknown.length)
    usage(`Unknown themes: ${unknown.join(', ') || 'none given'}. Known: ${Object.keys(kit.presets).join(', ')}`);
  const base = await serve(kit);
  console.log(
    `${TILES} tiles, ${MODE}, ${RUNS} runs, ${VIEWPORT.width}×${VIEWPORT.height}; frame time in ms: median / p95 / longest`,
  );
  console.log(
    `Reorder leaves out ticks under ${EMPTY_TICK} ms: uncapped Gecko spins through them when no tile has moved`,
  );
  for (const name of new Set(BROWSERS)) {
    if (closing) return;
    const { browser, label, missing } = await openers[name]();
    if (!browser) {
      console.log(`\n${missing}`);
      continue;
    }
    const measure = (theme, runs, steps) =>
      within(browser.run(base + theme, `measure(${runs}, ${steps})`), CASE_LIMIT, `${name}, ${theme}`);
    const { renderer } = await measure(names[0], 1, 4);
    const rows = {};
    for (const theme of names) {
      const { reorder, hover, resize, durations, cols } = await measure(theme, RUNS, STEPS);
      rows[theme] = {
        reorder: spread(reorder.filter((time) => time >= EMPTY_TICK)),
        hover: spread(hover),
        resize: spread(resize),
        'reorder lasts, ms': Math.round(at(durations, 0.5)),
        cols: cols.join('/'),
      };
    }
    console.log(`\n${browser.title}: ${label}; WebGL: ${renderer}`);
    console.table(rows);
    await browser.close();
  }
  console.log(`Finished in ${((performance.now() - started) / 1000).toFixed(0)} s`);
};

try {
  await main();
} catch (error) {
  if (!closing) {
    console.error(error);
    process.exitCode = 1;
  }
} finally {
  await closeAll();
}
