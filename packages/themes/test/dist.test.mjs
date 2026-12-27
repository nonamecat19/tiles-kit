import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import * as themes from '@tiles-kit/themes';

const { baseCss, presets, resolveTheme, themeToCss } = themes;
const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const read = (name) => readFileSync(path(`../dist/${name}`), 'utf8');
const names = Object.keys(presets);

const bundle = async (code) => {
  const id = path('./virtual-entry.js');
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
      { name: 'entry', resolveId: (name) => (name === id ? id : null), load: (name) => (name === id ? code : null) },
    ],
    build: { write: false, lib: { entry: id, formats: ['es'], fileName: () => 'x.js' } },
  });
  return (Array.isArray(out) ? out[0] : out).output[0].code;
};

test('dist holds two scripts and no shared chunk', () => {
  assert.deepEqual(
    readdirSync(path('../dist')).filter((name) => name.endsWith('.js')),
    ['dom.js', 'index.js'],
  );
  assert.match(read('dom.js'), /from\s*["']\.\/index\.js["']/);
});

test('both entries import without window and keep internals private', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  assert.deepEqual(Object.keys(await import('@tiles-kit/themes/dom')), ['applyTheme']);
  assert.deepEqual(
    Object.keys(themes).sort(),
    [
      ...names,
      'THEME_FIELDS',
      'TONES',
      'baseCss',
      'checkTheme',
      'compileTheme',
      'evalColor',
      'evalNum',
      'extendTheme',
      'isThemeName',
      'presets',
      'resolveTheme',
      'themeDefaults',
      'themeRules',
      'themeToCss',
      'valueToCss',
    ].sort(),
  );
});

test('each theme file is complete, all.css has the base once', () => {
  assert.equal(read('css/base.css'), baseCss());
  for (const name of names) assert.equal(read(`css/${name}.css`), baseCss() + themeToCss(presets[name]));
  assert.equal(read('css/all.css'), baseCss() + names.map((name) => themeToCss(presets[name])).join(''));
});

test('json files hold the theme and both resolved modes', () => {
  for (const name of names)
    assert.deepEqual(JSON.parse(read(`json/${name}.json`)), {
      theme: presets[name],
      light: resolveTheme(presets[name], 'light'),
      dark: resolveTheme(presets[name], 'dark'),
    });
});

test('a bundle with one preset contains no other', async () => {
  const code = await bundle(`export { masonry, compileTheme } from '@tiles-kit/themes';`);
  assert.match(code, /["'`]Masonry["'`]/);
  for (const { name, label } of Object.values(presets))
    if (name !== 'masonry') assert.doesNotMatch(code, new RegExp(`["'\`]${label}["'\`]`), name);
  for (const { name, page } of Object.values(presets))
    if (name !== 'masonry' && typeof page.ground === 'string' && page.ground.length === 7 && page.ground !== '#FFFFFF')
      assert.ok(!code.includes(page.ground), name);
});

test('the types of css, json, index and dom work for a consumer', () => {
  for (const config of ['tsconfig.json', 'tsconfig.node.json'])
    execFileSync(path('../../../node_modules/.bin/tsc'), ['-p', path(`./consumer/${config}`)], { stdio: 'pipe' });
});
