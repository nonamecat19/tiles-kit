import { readFileSync } from 'node:fs';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { THEME_FIELDS, TONES, baseCss, presets, themeToCss } from '../src/index';
import type { FieldKind } from '../src/index';
import { BROWSERS, launch } from './browsers';

const ADDED = ['--tk-done', '--tk-ondone', '--tk-warning', '--tk-onwarning', '--tk-error', '--tk-onerror'];
const FIELDS = THEME_FIELDS.filter(({ token }) => !ADDED.includes(token));

const before = (file: string) => readFileSync(new URL(`./before/${file}.css`, import.meta.url), 'utf8');

const PROPERTY: { [K in FieldKind]?: readonly [property: string, unset: string] } = {
  px: ['width', '777px'],
  length: ['border-top-left-radius', '777px'],
  number: ['line-height', '777'],
  em: ['letter-spacing', '777px'],
  seconds: ['transition-duration', '777s'],
  shown: ['display', 'flex'],
  fonts: ['font-family', 'unset-font'],
  color: ['color', 'rgb(7, 7, 7)'],
  paint: ['background', 'rgb(7, 7, 7)'],
  drops: ['filter', 'blur(7px)'],
  boxes: ['box-shadow', '7px 7px rgb(7, 7, 7)'],
};
const SIGNED = ['--tk-thumb-x', '--tk-thumb-y'];
const RULES = FIELDS.flatMap(({ token, kind }) => {
  const use = SIGNED.includes(token) ? (['margin-left', '777px'] as const) : PROPERTY[kind];
  return use && token !== '--tk-quant' ? [`.p${token.slice(4)}{${use[0]}:var(${token},${use[1]})}`] : [];
}).join('');
const PROBES = FIELDS.map(({ token }) => `<i class="p p${token.slice(4)}" data-token="${token}"></i>`).join('');
const TILES = TONES.flatMap((tone) =>
  ['', ' data-slot="x"'].map((slot) => `<div class="c" data-tile data-tone="${tone}"${slot}>${PROBES}</div>`),
).join('');
const NESTED = `<div data-tile data-tone="a"><div class="c" data-tk="field" data-tone="b">${PROBES}</div></div><div class="c" data-tk="input">${PROBES}</div>`;
const CELLS = 11;
const USE = `.p{display:block;position:absolute;font-size:16px;background-origin:padding-box}.c{color:var(--tk-ink,rgb(9,9,9))}${RULES}`;
const LIVE = ['', '--tk-mx:.5;--tk-my:-.3;--tk-px:37px;--tk-py:12px;--tk-hue:116'];

const read = () => {
  const props = [
    'width',
    'borderTopLeftRadius',
    'lineHeight',
    'letterSpacing',
    'transitionDuration',
    'display',
    'fontFamily',
    'color',
    'filter',
    'boxShadow',
    'marginLeft',
    'backgroundImage',
    'backgroundColor',
    'backgroundPosition',
    'backgroundSize',
    'backgroundRepeat',
  ];
  return [...document.querySelectorAll('.c')].flatMap((cell, n) =>
    [...cell.querySelectorAll<HTMLElement>(':scope > .p')].map((probe) => {
      const token = probe.dataset['token']!;
      const style = getComputedStyle(probe);
      const text = style.getPropertyValue(token).trim();
      const raw = /^--tk-(corner|nest|seat|travel|light)$/.test(token)
        ? text
        : /^--tk-(joint|quant)$/.test(token)
          ? Number.parseFloat(text) || text
          : '';
      return `${n} ${token} ${raw} ${props.map((name) => style[name as 'width']).join(' | ')}`;
    }),
  );
};

describe.each(BROWSERS)('%s', (name) => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await launch(name);
    page = await browser.newPage();
  });
  afterAll(() => browser.close());

  test.each(Object.values(presets))('$name computes to the same styles as before the theme objects', async (theme) => {
    const show = async (css: string, mode: string, live: string) => {
      await page.setContent(
        `<!doctype html><style>${css}${USE}</style><div class="c" data-theme="${theme.name}" data-mode="${mode}" style="${live}">${PROBES}${TILES}${NESTED}</div>`,
      );
      return page.evaluate(read);
    };
    for (const mode of ['light', 'dark'])
      for (const live of LIVE) {
        const was = await show(before('base') + before(theme.name), mode, live);
        expect(FIELDS).toHaveLength(THEME_FIELDS.length - ADDED.length);
        expect(was).toHaveLength(CELLS * FIELDS.length);
        expect(await show(baseCss() + themeToCss(theme), mode, live), `${mode} ${live}`).toEqual(was);
      }
  });
});
