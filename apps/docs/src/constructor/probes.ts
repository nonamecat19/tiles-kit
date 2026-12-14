import { TONES } from '@tile-kit/themes';
import type { Mode, Tone } from '@tile-kit/themes';
import { groundColors, readTile, toHex, toRgba } from '../contrast/index.ts';
import type { Reading } from '../contrast/index.ts';
import { h } from '../ui/index.ts';

export interface Probes {
  readonly elements: readonly HTMLElement[];
  ground(of: Mode): string;
  pageInk(of: Mode): string;
  accent(of: Mode): string;
  body(of: Mode, tone: Tone): string;
  ink(of: Mode, tone: Tone): string;
  muted(of: Mode, tone: Tone): string;
  readings(): Reading[];
}

const make = (theme: string, of: Mode): HTMLElement =>
  h(
    'div',
    { class: 'maker-probe', 'data-theme': theme, 'data-mode': of, 'aria-hidden': 'true' },
    h('i', { 'data-page': true, style: 'background:var(--tk-ground);color:var(--tk-ink0)' }),
    h('i', { 'data-hot': true, style: 'color:var(--tk-hot)' }),
    ...TONES.flatMap((tone) =>
      [false, true].map((guest) =>
        h(
          'div',
          { 'data-tile': `${tone}${guest}`, 'data-tone': tone, 'data-slot': guest ? tone : undefined },
          h('span', { class: 'mu', style: 'color:var(--tk-mu,inherit)' }),
          h('span', { class: 'n', style: 'color:var(--tk-num-ink)' }),
        ),
      ),
    ),
  );

const hex = (color: string): string => toHex(toRgba(color));
const tileAt = (tone: Tone): string => `[data-tone="${tone}"]:not([data-slot])`;

export function createProbes(theme: string): Probes {
  const roots: Record<Mode, HTMLElement> = { light: make(theme, 'light'), dark: make(theme, 'dark') };
  const styleOf = (of: Mode, selector: string, pseudo?: string) =>
    getComputedStyle(roots[of].querySelector(selector)!, pseudo);
  const pageColor = (of: Mode) => styleOf(of, '[data-page]').backgroundColor;
  return {
    elements: [roots.light, roots.dark],
    ground: (of) => hex(pageColor(of)),
    pageInk: (of) => hex(styleOf(of, '[data-page]').color),
    accent: (of) => hex(styleOf(of, '[data-hot]').color),
    body: (of, tone) => toHex(groundColors(styleOf(of, tileAt(tone), '::before'), toRgba(pageColor(of)))[0]!),
    ink: (of, tone) => hex(styleOf(of, tileAt(tone)).color),
    muted: (of, tone) => hex(styleOf(of, `${tileAt(tone)} .mu`).color),
    readings: () =>
      (['light', 'dark'] as const).flatMap((of) => {
        const ground = pageColor(of);
        return [...roots[of].querySelectorAll('[data-tile]')].flatMap((el) => readTile(el, of, ground));
      }),
  };
}
