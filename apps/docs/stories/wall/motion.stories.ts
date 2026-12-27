import type { Wall, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { pickArgTypes } from '../../src/argtypes.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { button, h, toggle } from '../../src/ui/index.ts';
import { NINE, box, wallHtml } from './kit/box.ts';
import type { Box } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { ready, settled } from './kit/play.ts';
import { figure, shuffle, turn } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Motion',
  id: 'wall-motion',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const WALL = wallHtml(NINE);

type Args = Pick<WallOptions, 'stiff' | 'damp' | 'stretch' | 'stagger' | 'travel' | 'quant' | 'tilt'>;

export const Motion: StoryObj<Args> = {
  name: 'Motion settings',
  args: { stiff: 180, damp: 0.7, stretch: 0.6, stagger: 20, travel: 'glide', quant: 0, tilt: 0 },
  argTypes: pickArgTypes('stiff', 'damp', 'stretch', 'stagger', 'travel', 'quant', 'tilt'),
  parameters: { docs: codeOf<Args>((args) => pageCode(WALL, args as Record<string, unknown>)) },
  render: live<Args>((args) => {
    const out = facts({ state: 'at rest', 'last move': '—' });
    let started = 0;
    const move = (action: (api: Wall) => void) => {
      started = performance.now();
      out.set({ state: 'moving' });
      made.run(action);
    };
    const made = box({
      html: WALL,
      options: { cols: 6, ...args },
      before: (el) =>
        el.addEventListener('tk-rest', () => {
          out.set({ state: 'at rest' });
          if (started) out.set({ 'last move': `${((performance.now() - started) / 1000).toFixed(2)} s` });
          started = 0;
        }),
    });
    return {
      element: lab({
        label: 'Motion settings',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('Shuffle', () => move(shuffle)),
            button('Move the first three', () => move((api) => turn(api)), true),
          ),
          made.element,
        ],
        output: [out.element],
      }),
      update: made.set,
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    let rests = 0;
    el.addEventListener('tk-rest', () => rests++);
    turn(api);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      await waitFor(() => expect(rests).toBe(1), { timeout: 8000 });
    await settled(el);
  },
};

function together(all: readonly Box[]): (action: 'shuffle' | 'turn') => void {
  return (action) => {
    const first = all[0]?.wall;
    if (!first) return;
    if (action === 'shuffle') shuffle(first);
    else turn(first);
    const saved = first.save();
    for (const one of all.slice(1)) one.run((api) => api.load(saved));
  };
}

const slowed = (options: WallOptions): WallOptions => ({
  ...options,
  stiff: (options.stiff ?? 180) / 16,
  stagger: (options.stagger ?? 0) * 4,
});

const COMPARE: readonly (readonly [string, WallOptions])[] = [
  ['`damp: 1`, no oscillation', { damp: 1, stretch: 0 }],
  ['`damp: 0.45`, springy', { damp: 0.45, stretch: 0 }],
  ['`stretch: 1`, the leading edge goes ahead', { damp: 0.82, stretch: 1 }],
  ['`stagger: 40`, a wave from the corner', { damp: 0.82, stagger: 40 }],
];

export const Compare: StoryObj = {
  name: 'Slow motion comparison',
  parameters: {
    docs: codeOf(() =>
      COMPARE.map(
        ([, options]) =>
          `<div data-wall ${Object.entries(options)
            .map(([key, value]) => `data-${key}="${value}"`)
            .join(' ')}>…</div>`,
      ).join('\n'),
    ),
  },
  render: live(() => {
    const all = COMPARE.map(([caption, options]) => ({
      caption,
      options,
      made: box({ html: WALL, options: { cols: 6, r: 14, gap: 8, ...slowed(options) } }),
    }));
    const play = together(all.map(({ made }) => made));
    const slow = toggle({
      label: 'Four times slower',
      value: true,
      onChange: (on) =>
        all.forEach(({ made, options }) => made.set(on ? slowed(options) : { stiff: 180, stagger: 0, ...options })),
    });
    return {
      element: lab({
        label: 'Motion comparison',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('Shuffle all', () => play('shuffle')),
            button('Move the first three', () => play('turn'), true),
            slow.element,
          ),
          h('div', { class: 'wk-grid wk-small' }, ...all.map(({ caption, made }) => figure(caption, made.element))),
        ],
      }),
      destroy: () => all.forEach(({ made }) => made.destroy()),
    };
  }),
};

export const Travel: StoryObj<Pick<WallOptions, 'stiff' | 'quant'>> = {
  name: 'Travel: glide, lift, fold',
  args: { stiff: 90, quant: 0 },
  argTypes: pickArgTypes('stiff', 'quant'),
  parameters: {
    docs: codeOf(() =>
      ['glide', 'lift', 'fold'].map((name) => `<div data-wall data-travel="${name}">…</div>`).join('\n'),
    ),
  },
  render: live<Pick<WallOptions, 'stiff' | 'quant'>>((args) => {
    const all = (['glide', 'lift', 'fold'] as const).map((travel) => ({
      travel,
      made: box({ html: WALL, options: { cols: 6, r: 14, gap: 8, travel, ...args } }),
    }));
    const play = together(all.map(({ made }) => made));
    return {
      element: lab({
        label: 'Travel',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('Shuffle all', () => play('shuffle')),
            button('Move the first three', () => play('turn'), true),
          ),
          h(
            'div',
            { class: 'wk-grid wk-small' },
            ...all.map(({ travel, made }) => figure(`\`${travel}\``, made.element)),
          ),
        ],
      }),
      update: (changed) => all.forEach(({ made }) => made.set(changed)),
      destroy: () => all.forEach(({ made }) => made.destroy()),
    };
  }),
};

export const Reduced: StoryObj = {
  name: 'Reduced motion',
  parameters: { docs: codeOf(() => "import { calm } from 'tiles-kit/core';\n\nconsole.log(calm());", 'ts') },
  render: live(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const out = facts();
    const paint = () =>
      out.set({
        'prefers-reduced-motion': query.matches ? 'reduce' : 'no-preference',
        behavior: query.matches ? 'tiles take their places at once' : 'tiles move',
      });
    const made = box({ html: WALL, options: { cols: 6 } });
    query.addEventListener('change', paint);
    paint();
    return {
      element: lab({
        label: 'Reduced motion',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('Shuffle', () => made.run(shuffle)),
          ),
          made.element,
        ],
        output: [out.element],
      }),
      destroy() {
        query.removeEventListener('change', paint);
        made.destroy();
      },
    };
  }),
};
