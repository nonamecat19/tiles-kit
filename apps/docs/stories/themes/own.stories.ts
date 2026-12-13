import type { Meta, StoryObj } from '@storybook/html-vite';
import { extendTheme, presets, themeToCss } from '@tiles-kit/themes';
import type { Overrides, Preset } from '@tiles-kit/themes';
import { extendCode } from '../../src/constructor';
import { code, h, list, note, p } from '../../src/demo/doc';
import {
  AA,
  PARTS,
  demoWall,
  keep,
  page,
  pageCleanup,
  pageParameters,
  passes,
  storyLink,
  text,
  toneWall,
  track,
} from '../../src/demo';
import type { DemoTileId, PageContext, Reading } from '../../src/demo';

const meta: Meta = {
  title: 'Themes/Your own theme',
  id: 'themes-own',
  tags: ['!autodocs'],
  parameters: pageParameters,
  beforeEach: pageCleanup,
};

export default meta;

const FIRST = `[data-theme="clay"] {
  --tk-ground: #e9e4dc;
  --tk-ink0: #221d18;
  --tk-ink: #221d18;
  --tk-pick: #221d18;
  --tk-hot: #2f6b4f;
  --tk-onhot: #ffffff;
  --tk-body: #faf8f4;
  --tk-gap: 10px;
  --tk-r: 18px;
}`;

const TONED = `[data-theme="clay"] :where([data-tone="a"]) {
  --tk-body: #2b2520;
  --tk-ink: #faf8f4;
  --tk-on: #2b2520;
}
[data-theme="clay"] :where([data-tone="b"]) {
  --tk-body: #2f6b4f;
  --tk-ink: #ffffff;
  --tk-on: #2f6b4f;
  --tk-hot: #ffffff;
  --tk-onhot: #2f6b4f;
}
[data-theme="clay"] :where([data-tone="d"]) {
  --tk-body: #d8d0c4;
  --tk-mu: #4d443a;
}`;

const DARK = `[data-theme="clay"]:where([data-mode="dark"]) {
  --tk-ground: #14110e;
  --tk-ink0: #f3eee6;
  --tk-ink: #f3eee6;
  --tk-pick: #8fd0b0;
  --tk-hot: #8fd0b0;
  --tk-onhot: #14110e;
  --tk-body: #2a2520;
}
[data-theme="clay"]:where([data-mode="dark"]) :where([data-tone="a"]) {
  --tk-body: #f3eee6;
  --tk-ink: #221d18;
  --tk-on: #f3eee6;
}
[data-theme="clay"]:where([data-mode="dark"]) :where([data-tone="d"]) {
  --tk-body: #443c34;
  --tk-mu: #d8d0c4;
}`;

const GUEST = `[data-theme="clay"] {
  --tk-nest: inset;
  --tk-inset: 10px;
}
[data-theme="clay"] :where([data-slot]) {
  --tk-shadow: drop-shadow(0 2px 3px rgba(0, 0, 0, .35));
}
[data-theme="clay"] :where([data-slot][data-tone="a"]) {
  --tk-body: #4a4038;
}`;

const MOTION = `[data-theme="clay"] :where([data-tile]) {
  --tk-shadow: drop-shadow(0 8px 10px rgba(34, 29, 24, .2));
  --tk-move-shadow: drop-shadow(0 6px 0 rgba(34, 29, 24, .12));
}`;

const CHANGES: Overrides = {
  vars: { '--tk-gap': '6px', '--tk-r': '20px', '--tk-corner': 'bevel' },
  tones: { d: { '--tk-body': '#C9D4CE' } },
  dark: { tones: { d: { '--tk-body': '#2A3932' } } },
};

const SAMPLE_TILES: readonly DemoTileId[] = ['clock', 'date', 'music', 'play', 'cpu', 'vol'];
const WEAK = '#8f867b';
const STRONG = '#5d554b';
const rename = (css: string, name: string) => css.replaceAll('"clay"', `"${name}"`);

function sample(
  context: PageContext,
  name: string,
  label: string,
  css: string,
  tiles: readonly DemoTileId[] = SAMPLE_TILES,
): HTMLElement {
  const style = document.head.appendChild(h('style', { 'data-tiles-kit': name }, css));
  const demo = demoWall({ theme: name, themeLabel: label, mode: context.mode, tiles, frame: 'small', running: false });
  context.onMode((mode) => demo.demo.setMode(mode));
  return track(h('div', { class: 'doc-stage' }, demo), () => {
    demo.demo.destroy();
    style.remove();
  });
}

function measured(context: PageContext, name: string, css: string, part: Reading['part']): HTMLElement {
  const style = document.head.appendChild(h('style', { 'data-tiles-kit': name }, css));
  const out = h('p', { role: 'status' });
  const made = toneWall(name, context.mode, (all) => {
    const bad = all.filter((r) => r.part === part && !passes(r.range));
    out.className = bad.length ? 'doc-bad' : 'doc-good';
    out.textContent = bad.length
      ? `Below ${AA}: ${bad.map((r) => `tone ${r.tone}${r.guest ? ', guest' : ''}, ${PARTS[r.part]} ${text(r.range)}`).join('; ')}.`
      : `All values are at least ${AA}.`;
  });
  return track(h('div', {}, h('div', { class: 'doc-stage', style: 'margin-bottom:10px' }, made.element), out), () =>
    style.remove(),
  );
}

const beside = (sampleCode: string, live: HTMLElement, label: string) =>
  h('div', { class: 'doc-pair' }, code(sampleCode, label), live);

export const Own: StoryObj = {
  name: 'Your own theme',
  render: keep(() =>
    page((context) => {
      const base = presets['masonry']!;
      const mine: Preset = extendTheme(base, { ...CHANGES, name: 'my-masonry' });
      const step2 = `${FIRST}\n${TONED}`;
      const step3 = `${step2}\n${DARK}`;
      const own = (color: string) =>
        `[data-theme="clay"] :where([data-tone="c"]) {\n  --tk-mu: ${color};\n}\n[data-theme="clay"]:where([data-mode="dark"]) :where([data-tone="c"]) {\n  --tk-mu: #d8d0c4;\n}`;
      return [
        h('h1', {}, 'Your own theme'),
        p(
          'A theme is a set of CSS variables on an element with `data-theme`. Below, the `clay` theme is built step by step. Every example runs on a wall next to its code.',
          'doc-lead',
        ),
        h('div', { class: 'doc-bar' }, context.modeChoice()),

        h('h2', {}, '1. CSS only'),
        p(
          'Load `@tiles-kit/core/css` and `@tiles-kit/themes/css/base.css`. The second file gives default sizes for the slider, bars and fonts. Then set the colors. Nine variables are enough to start.',
        ),
        beside(FIRST, sample(context, 'clay-1', 'Clay', rename(FIRST, 'clay-1')), 'First step'),
        p('There is no dark version yet, so the switch does not change this theme.'),

        h('h2', {}, '2. Tones'),
        p(
          'A tile gets its tone from the `data-tone` attribute: `a`, `b`, `c` or `d`. The theme decides what each tone means. In most ready-made themes `a` has the most contrast, `b` is colored, `c` and `d` are calm.',
        ),
        p(
          'A tone usually sets `--tk-body` and `--tk-ink`. If the accent is hard to see on this background, also change `--tk-hot` and `--tk-onhot` in the tone.',
        ),
        beside(TONED, sample(context, 'clay-2', 'Clay', rename(step2, 'clay-2')), 'Tones'),
        note(
          'Wrap `[data-tone]`, `[data-tile]` and `[data-slot]` in `:where()`. Then all rules of the theme have the same weight, and the later one wins. The order is: tiles, tones, guests, guests of one tone, then the same for the dark version.',
        ),

        h('h2', {}, '3. Dark version'),
        p(
          'The dark version is turned on by `data-mode="dark"` on the same element as `data-theme`. Write only what changes. The rest comes from the light version.',
        ),
        beside(DARK, sample(context, 'clay-3', 'Clay', rename(step3, 'clay-3')), 'Dark version'),

        h('h2', {}, '4. Guest tiles'),
        p(
          'A guest tile has the `data-slot` attribute. The `--tk-nest` variable decides how it sits: `cut` cuts out a place for it, `inset` puts it on top of the host, `plain` places it in the grid as an ordinary tile.',
        ),
        p(
          'Guests can have their own shadow or body. A rule with `[data-slot][data-tone="a"]` applies only to guests of that tone.',
        ),
        beside(GUEST, sample(context, 'clay-4', 'Clay', rename(`${step3}\n${GUEST}`, 'clay-4')), 'Guest tiles'),

        h('h2', {}, '5. Based on a preset'),
        p(
          '`extendTheme` takes a preset and changes to it, and returns a new theme. The preset stays unchanged. `themeToCss` turns a theme into a CSS string.',
        ),
        beside(
          extendCode('masonry', CHANGES, 'my-masonry'),
          sample(context, 'my-masonry', 'My masonry', themeToCss(mine)),
          'extendTheme',
        ),
        list([
          '`vars` applies to the whole theme.',
          '`tile` applies to all tiles.',
          '`tones` applies to tiles of one tone.',
          '`guest` applies to guest tiles, `guestTones` to guest tiles of one tone.',
          '`dark` contains the same fields for the dark version.',
        ]),
        note(
          'You can also change a preset with CSS alone if you load your file after the preset file. But the rules have the same weight, so the light value from your file overrides the preset’s dark value. Repeat the dark value in your file too.',
          'The constructor does this for you: on the CSS tab it adds the dark lines you need.',
        ),

        h('h2', {}, '6. Contrast'),
        p(
          `Normal text needs a contrast of at least ${AA}. Check text, muted text and numbers on every tone, separately for the light and dark versions. If the body is a gradient, measure the worst spot.`,
        ),
        p('An example with muted text that is too weak on tone `c` in the light version:'),
        beside(
          own(WEAK),
          measured(context, 'clay-5', rename(`${step3}\n${own(WEAK)}`, 'clay-5'), 'mu'),
          'Contrast too low',
        ),
        p('A darker color fixes it:'),
        beside(
          own(STRONG),
          measured(context, 'clay-6', rename(`${step3}\n${own(STRONG)}`, 'clay-6'), 'mu'),
          'Enough contrast',
        ),

        h('h2', {}, '7. Look in motion'),
        p(
          'If the theme has blurred shadows or complex gradients, give the tile a cheaper version for the time of motion: `--tk-move-shadow`, `--tk-move-body`, `--tk-move-rim`, and `--tk-move-wall-shadow` for the whole wall. Without them a moving tile looks the same as at rest.',
        ),
        code(MOTION, 'Look in motion'),
        list([
          'Every tone or guest rule that changes the body, rim or shadow needs its own motion value. Otherwise the tile gets the motion value of the more general rule.',
          '`extendTheme` does this for you: if you change a value and do not give a motion value, it drops the motion value of the preset.',
          'In plain CSS after a preset, write `--tk-move-body: initial` next to your `--tk-body`.',
        ]),

        h('h2', {}, 'Limit: a theme inside a theme'),
        p(
          'Do not nest an element with `data-theme` in another element with `data-theme`. The outer theme’s tone rules, such as `[data-theme="masonry"] :where([data-tone="a"])`, also match the inner theme’s tiles. A tile then gets colors from both themes. Several themes side by side on one page work.',
        ),

        h('h2', {}, 'Next'),
        h(
          'ul',
          {},
          h(
            'li',
            {},
            h('a', { href: storyLink('constructor--playground'), target: '_top' }, 'Constructor'),
            ' shows changes at once and checks contrast.',
          ),
          h(
            'li',
            {},
            h('a', { href: storyLink('themes-variables--variables'), target: '_top' }, 'Variables'),
            ' is the reference with default values.',
          ),
        ),
        p(
          '`resolveTheme` turns a theme into data for apps without CSS. To keep your theme suitable for it, write colors as `#rrggbb`, `rgba()` or `oklch()`, and sizes in px. `resolveTheme` throws an error if it cannot read a value.',
        ),
      ];
    }),
  ),
};
