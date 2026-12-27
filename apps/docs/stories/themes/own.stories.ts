import type { Meta, StoryObj } from '@storybook/html-vite';
import { extendTheme, masonry, themeToCss } from '@tiles-kit/themes';
import type { ThemeDefinition, ThemeOverrides } from '@tiles-kit/themes';
import { extendCode } from '../../src/constructor/index.ts';
import { demoWall } from '../../src/demo/index.ts';
import type { DemoTileId } from '../../src/demo/index.ts';
import { AA, PARTS, passes, text, toneWall } from '../../src/contrast/index.ts';
import type { Reading } from '../../src/contrast/index.ts';
import { keep, page, pageCleanup, pageParameters, storyLink, track } from '../../src/story/index.ts';
import type { PageContext } from '../../src/story/index.ts';
import { code, h, list, literal, note, p } from '../../src/ui/index.ts';

const meta: Meta = {
  title: 'Themes/Your own theme',
  id: 'themes-own',
  tags: ['!autodocs'],
  parameters: pageParameters,
  beforeEach: pageCleanup,
};

export default meta;

const FIRST: ThemeDefinition = {
  name: 'clay',
  label: 'Clay',
  wall: { gap: 10, r: 18 },
  page: { ground: '#e9e4dc', ink: '#221d18', pick: '#221d18' },
  common: { body: '#faf8f4', ink: '#221d18', hot: '#2f6b4f', onHot: '#ffffff' },
};

const TONED = {
  tones: {
    a: { body: '#2b2520', ink: '#faf8f4', onInk: '#2b2520' },
    b: { body: '#2f6b4f', ink: '#ffffff', onInk: '#2f6b4f', hot: '#ffffff', onHot: '#2f6b4f' },
    d: { body: '#d8d0c4', muted: '#4d443a' },
  },
} satisfies Partial<ThemeDefinition>;

const STATUS = {
  common: {
    ...FIRST.common,
    status: {
      done: '#5aa583',
      onDone: '#14110e',
      warning: '#f0c36a',
      onWarning: '#221d18',
      error: '#97332a',
      onError: '#ffffff',
    },
  },
} satisfies Partial<ThemeDefinition>;

const DARK = {
  dark: {
    page: { ground: '#14110e', ink: '#f3eee6', pick: '#8fd0b0' },
    common: { body: '#2a2520', ink: '#f3eee6', hot: '#8fd0b0', onHot: '#14110e' },
    tones: {
      a: { body: '#f3eee6', ink: '#221d18', onInk: '#f3eee6' },
      d: { body: '#443c34', muted: '#d8d0c4' },
    },
  },
} satisfies Partial<ThemeDefinition>;

const GUEST = {
  guest: { shadow: [{ dy: 2, blur: 3, color: 'rgba(0, 0, 0, .35)' }] },
  guestTones: { a: { body: '#4a4038' } },
} satisfies Partial<ThemeDefinition>;
const GUEST_WALL = { ...FIRST.wall, nest: 'inset', inset: 10 } satisfies ThemeDefinition['wall'];

const MOTION = {
  common: {
    ...FIRST.common,
    shadow: [{ dy: 8, blur: 10, color: 'rgba(34, 29, 24, .2)' }],
    moving: { shadow: [{ dy: 6, color: 'rgba(34, 29, 24, .12)' }] },
  },
} satisfies Partial<ThemeDefinition>;

const CHANGES: ThemeOverrides = {
  name: 'my-masonry',
  wall: { gap: 6, r: 20, corner: 'bevel' },
  tones: { d: { body: '#C9D4CE' } },
  dark: { tones: { d: { body: '#2A3932' } } },
};

const BY_HAND = `[data-theme="clay"] {
  --tk-gap: 10px;
  --tk-ground: #e9e4dc;
  --tk-body: #faf8f4;
  --tk-ink: #221d18;
}
[data-theme="clay"] :where([data-tone="b"]) {
  --tk-body: #2f6b4f;
  --tk-ink: #ffffff;
}
[data-theme="clay"]:where([data-mode="dark"]) {
  --tk-ground: #14110e;
  --tk-body: #2a2520;
  --tk-ink: #f3eee6;
}`;

const fields = (part: object): string =>
  Object.entries(part)
    .map(([key, value]) => `${key}: ${literal(value, { open: true })},`)
    .join('\n');

const SAMPLE_TILES: readonly DemoTileId[] = ['clock', 'date', 'music', 'play', 'cpu', 'vol'];
const WEAK = '#8f867b';
const STRONG = '#5d554b';

function sample(
  context: PageContext,
  theme: ThemeDefinition,
  tiles: readonly DemoTileId[] = SAMPLE_TILES,
): HTMLElement {
  const { name, label = name } = theme;
  const style = document.head.appendChild(h('style', { 'data-tiles-kit': name }, themeToCss(theme)));
  const demo = demoWall({ theme: name, themeLabel: label, mode: context.mode, tiles, frame: 'small', running: false });
  context.onMode((mode) => demo.demo.setMode(mode));
  return track(h('div', { class: 'doc-stage' }, demo), () => {
    demo.demo.destroy();
    style.remove();
  });
}

function measured(context: PageContext, theme: ThemeDefinition, part: Reading['part']): HTMLElement {
  const { name } = theme;
  const style = document.head.appendChild(h('style', { 'data-tiles-kit': name }, themeToCss(theme)));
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
      const mine = extendTheme(masonry, CHANGES);
      const toned: ThemeDefinition = { ...FIRST, ...TONED, name: 'clay-2' };
      const both: ThemeDefinition = { ...toned, ...DARK, name: 'clay-3' };
      const muted = (color: string) => ({
        tones: { c: { muted: color } },
        dark: { tones: { c: { muted: '#d8d0c4' } } },
      });
      const withMuted = (name: string, color: string) => extendTheme(both, { name, ...muted(color) });
      return [
        h('h1', {}, 'Your own theme'),
        p(
          'A theme is a plain object of the type `ThemeDefinition`. Below, the `clay` theme is built step by step. Every example runs on a wall next to its code.',
          'doc-lead',
        ),
        h('div', { class: 'doc-bar' }, context.modeChoice()),

        h('h2', {}, '1. The first colors'),
        p(
          'Every field is optional except `name`. TypeScript reports a wrong name or a wrong value. Numbers are in px where the field is a length. These colors and sizes are enough to start.',
        ),
        beside(
          `import type { ThemeDefinition } from 'tiles-kit/themes';\n\nexport const clay: ThemeDefinition = ${literal(FIRST, { open: true })};`,
          sample(context, { ...FIRST, name: 'clay-1' }),
          'First step',
        ),
        p('Put the theme on an element. `page` paints the background of that element, for example of the whole page.'),
        code(
          `import { applyTheme } from 'tiles-kit/themes/dom';\n\nconst applied = applyTheme('#app', { theme: clay, mode: 'light', page: true });\n\napplied.set({ mode: 'dark' });\napplied.destroy();`,
          'JS',
        ),
        code(`import { Theme } from 'tiles-kit/react';\n\n<Theme theme={clay} mode="light" page>…</Theme>;`, 'React'),
        p('There is no dark version yet, so the switch does not change this theme.'),

        h('h2', {}, '2. Tones'),
        p(
          'A tile gets its tone from the `data-tone` attribute: `a`, `b`, `c` or `d`. The theme decides what each tone means. In most ready-made themes `a` has the most contrast, `b` is colored, `c` and `d` are calm.',
        ),
        p(
          'A tone usually sets `body` and `ink`. If the accent is hard to see on this background, also change `hot` and `onHot` in the tone.',
        ),
        beside(fields(TONED), sample(context, toned), 'Add to clay'),
        p(
          'The colors for “done”, “warning” and “error” are in `status`. Each fill has its own text color. If you leave them out, the theme gets the usual green, amber and red.',
        ),
        code(fields(STATUS), 'Change in clay'),
        h('h2', {}, '3. Dark version'),
        p(
          "`dark` holds the same fields for the dark version, which is turned on by `mode: 'dark'`. Write only what changes. The rest comes from the light version.",
        ),
        beside(fields(DARK), sample(context, both), 'Add to clay'),

        h('h2', {}, '4. Guest tiles'),
        p(
          'A guest tile has the `data-slot` attribute. The `wall.nest` field decides how it sits: `cut` cuts out a place for it, `inset` puts it on top of the host, `plain` places it in the grid as an ordinary tile.',
        ),
        p('Guests can have their own shadow or body in `guest`. `guestTones` applies only to guests of one tone.'),
        beside(
          fields({ wall: GUEST_WALL, ...GUEST }),
          sample(context, { ...both, ...GUEST, wall: GUEST_WALL, name: 'clay-4' }),
          'Change in clay',
        ),

        h('h2', {}, '5. Based on a preset'),
        p('`extendTheme` takes a preset and changes to it, and returns a new theme. The preset stays unchanged.'),
        beside(extendCode('masonry', CHANGES), sample(context, { ...mine, label: 'My masonry' }), 'extendTheme'),
        list([
          '`wall`, `page` and `type` hold the settings of the wall, the page colors and the fonts.',
          '`common` applies to everything inside the theme, also outside the tiles.',
          '`tile` applies to all tiles.',
          '`tones` applies to tiles of one tone.',
          '`guest` applies to guest tiles, `guestTones` to guest tiles of one tone.',
          '`dark` contains the same fields for the dark version.',
        ]),
        p(
          '`tile` is stronger than `common`, a tone is stronger than `tile`, `guest` is stronger than a tone, and `guestTones` is the strongest.',
        ),
        p('Two special values help to remove something the preset has:'),
        list([
          '`[]` means “none”: `shadow: []` removes the shadow.',
          '`null` returns the usual value: `moving: { body: null }` makes a moving tile look as at rest.',
        ]),
        h('h3', {}, 'Values without a field'),
        p(
          '`vars` takes CSS variables as text: your own ones, or a value that the fields cannot express, such as a gradient in another color space. Browsers use them as they are. `resolveTheme` cannot read them, so native apps do not get them.',
        ),
        code("common: {\n  vars: { '--tk-body': 'linear-gradient(in oklab, #ffffff, #d8d0c4)' },\n},", 'vars'),
        note(
          'Text that could break out of the CSS rule is refused. But `url()` is allowed, and it loads an address. If themes come from other users, check their values yourself or do not accept `vars`.',
        ),
        h('h2', {}, '6. Contrast'),
        p(
          `Normal text needs a contrast of at least ${AA}. Check text, muted text and numbers on every tone, separately for the light and dark versions. If the body is a gradient, measure the worst spot.`,
        ),
        p('An example with muted text that is too weak on tone `c` in the light version:'),
        beside(fields(muted(WEAK)), measured(context, withMuted('clay-5', WEAK), 'mu'), 'Contrast too low'),
        p('A darker color fixes it:'),
        beside(fields(muted(STRONG)), measured(context, withMuted('clay-6', STRONG), 'mu'), 'Enough contrast'),

        h('h2', {}, '7. Look in motion'),
        p(
          'If the theme has blurred shadows or complex gradients, give the tile a cheaper version for the time of motion: `moving.shadow`, `moving.body` and `moving.rim` beside the usual fields, and `page.moving.shadow` for the whole wall. Without them a moving tile looks the same as at rest.',
        ),
        code(fields(MOTION), 'Change in clay'),
        list([
          'Every tone or guest that changes the body, rim or shadow needs its own motion value. Otherwise the tile gets the motion value of the more general rule.',
          '`extendTheme` does this for you: if you change a value and do not give a motion value, it drops the motion value of the preset.',
        ]),

        h('h2', {}, '8. The same in CSS'),
        p(
          '`themeToCss` turns a theme into CSS text, for example for a static file. `baseCss` gives the base styles, which a page needs once. Write `data-theme` and `data-mode` in the markup yourself. `data-page` paints the background.',
        ),
        code(
          `import { baseCss, themeToCss } from 'tiles-kit/themes';\nimport { writeFileSync } from 'node:fs';\n\nwriteFileSync('clay.css', baseCss() + themeToCss(clay));`,
          'Static file',
        ),
        code(`<div data-theme="clay" data-mode="light" data-page>\n  <main data-wall>…</main>\n</div>`, 'Markup'),
        p(
          'You can also write the variables by hand. The “Variables” page shows the variable for each field. Load `tiles-kit/themes/css/base.css` first: it gives default sizes for the slider, bars and fonts.',
        ),
        code(BY_HAND, 'CSS by hand'),
        note(
          'Wrap `[data-tone]`, `[data-tile]` and `[data-slot]` in `:where()`. Then all rules of the theme have the same weight, and the later one wins. The order is: tiles, tones, guests, guests of one tone, then the same for the dark version.',
        ),
        note(
          'You can also change a preset with CSS alone if you load your file after the preset file. But the rules have the same weight, so the light value from your file overrides the preset’s dark value. Repeat the dark value in your file too. Also write `--tk-move-body: initial` next to your `--tk-body` if the preset has a body for motion.',
          'The constructor does this for you: on the CSS tab it adds the lines you need.',
        ),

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
          '`resolveTheme` turns a theme into data for apps without CSS. `checkTheme` lists everything it cannot read, such as known variables in `vars`. `resolveTheme` throws an error for the first of them.',
        ),
      ];
    }),
  ),
};
