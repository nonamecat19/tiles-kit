import type { Corner, Nest, Tiles, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { choice, pickArgTypes, range } from '../../src/argtypes.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { h } from '../../src/ui/index.ts';
import { box, tile, wallHtml } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { overlaps, ready } from './kit/play.ts';
import { figure } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Cuts and slots',
  id: 'wall-nesting',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

interface CutArgs {
  corner: Corner;
  w: number;
  h: number;
  guest: boolean;
}

const cutHtml = ({ corner, w, h: high, guest }: CutArgs) =>
  wallHtml([
    tile('host', {
      w: 4,
      h: 3,
      ...(w && high ? { cut: corner, cutW: w, cutH: high } : {}),
      tone: 'a',
      content: '<div data-in>host</div>',
    }),
    tile('guest', {
      w: 1,
      h: 1,
      ...(guest ? { slot: 'host' } : {}),
      tone: 'b',
      content: '<button data-in type="button">guest</button>',
    }),
    tile('c', { w: 2, h: 1, tone: 'c' }),
    tile('d', { w: 2, h: 2, tone: 'd' }),
  ]);

export const Cut: StoryObj<CutArgs> = {
  name: 'Cut and guest',
  args: { corner: 'br', w: 2, h: 1, guest: true },
  argTypes: {
    corner: choice('Cut', 'The host corner the cells are cut from.', ['tl', 'tr', 'br', 'bl']),
    w: range('Cut', 'Cut width in cells.', [0, 4, 1]),
    h: range('Cut', 'Cut height in cells.', [0, 3, 1]),
    guest: {
      description: 'Whether the second tile has `data-slot="host"`.',
      control: { type: 'boolean' },
      table: { category: 'Cut', type: { summary: 'boolean' } },
    },
  },
  parameters: { docs: codeOf<CutArgs>((args) => pageCode(cutHtml(args), { cols: 6 })) },
  render: live<CutArgs>((args) => {
    const made = box({ html: cutHtml(args), sizes: true, options: { cols: 6 } });
    return {
      element: lab({ label: 'Cut and guest', stage: [made.element] }),
      update(_, all) {
        const host = made.el.querySelector<HTMLElement>('[data-tile="host"]')!;
        host.toggleAttribute('data-cut', all.w > 0 && all.h > 0);
        if (all.w && all.h) Object.assign(host.dataset, { cut: all.corner, cutW: String(all.w), cutH: String(all.h) });
        made.el.querySelector('[data-tile="guest"]')!.toggleAttribute('data-slot', all.guest);
        if (all.guest) made.el.querySelector<HTMLElement>('[data-tile="guest"]')!.dataset['slot'] = 'host';
      },
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    const guest = api.info()!.items['guest']!;
    await expect(guest).toEqual({ x: 2, y: 2, w: 2, h: 1, host: 'host' });
    await expect(overlaps(el, api.info()!)).toEqual([]);
  },
};

const MODES = wallHtml([
  tile('host', { w: 4, h: 3, cut: 'br', cutW: 2, cutH: 1, tone: 'a', content: '<div data-in>host</div>' }),
  tile('guest', {
    w: 2,
    h: 1,
    slot: 'host',
    tone: 'b',
    content: '<button data-in type="button">guest</button>',
  }),
  tile('c', { w: 2, h: 1, tone: 'c' }),
  tile('d', { w: 2, h: 1, tone: 'd' }),
]);

const MODE_TILES: Tiles = {
  host: { sizePlain: { w: 3, h: 2 } },
  guest: { sizePlain: { w: 1, h: 2 } },
};

const CAPTIONS: Record<Nest, string> = {
  cut: '`cut`: the guest sits in the cut, with a seam between them',
  inset: '`inset`: the host is whole, the guest lies on top of it',
  plain: '`plain`: no cuts or guests, `sizePlain` applies',
};

type ModeArgs = Pick<WallOptions, 'inset' | 'seat' | 'gap' | 'r'>;

export const Modes: StoryObj<ModeArgs> = {
  name: 'Three nest modes',
  args: { inset: 12, seat: 'concentric', gap: 12, r: 24 },
  argTypes: (({ inset, seat, gap, r }) => {
    const { if: _a, ...insetDoc } = inset;
    const { if: _b, ...seatDoc } = seat;
    return { inset: insetDoc, seat: seatDoc, gap, r };
  })(pickArgTypes('inset', 'seat', 'gap', 'r')),
  parameters: {
    docs: codeOf<ModeArgs>((args) => pageCode(MODES, { cols: 4, nest: 'inset', ...args, tiles: MODE_TILES })),
  },
  render: live<ModeArgs>((args) => {
    const all = (['cut', 'inset', 'plain'] as const).map((nest) => ({
      nest,
      made: box({ html: MODES, sizes: true, options: { cols: 4, nest, ...args, tiles: MODE_TILES } }),
    }));
    return {
      element: lab({
        label: 'Three nest modes',
        stage: [h('div', { class: 'wk-grid' }, ...all.map(({ nest, made }) => figure(CAPTIONS[nest], made.element)))],
      }),
      update: (changed) => all.forEach(({ made }) => made.set(changed)),
      destroy: () => all.forEach(({ made }) => made.destroy()),
    };
  }),
  play: async ({ canvasElement }) => {
    const [cut, inset, plain] = await Promise.all([0, 1, 2].map((i) => ready(canvasElement, i)));
    await expect(cut!.api.info()!.items['guest']!.host).toBe('host');
    await expect(inset!.api.info()!.items['guest']!.host).toBe('host');
    await expect(plain!.api.info()!.items['guest']).toMatchObject({ w: 1, h: 2, host: null });
    await expect(plain!.api.info()!.items['host']).toMatchObject({ w: 3, h: 2 });
  },
};

const MANY = wallHtml([
  tile('host', {
    w: 6,
    h: 4,
    tone: 'a',
    content: '<div data-in style="align-items:center;justify-content:center">four cuts</div>',
  }),
  ...['1', '2', '3', '4', '5'].map((id, i) =>
    tile(id, {
      w: 1,
      h: 1,
      slot: 'host',
      tone: (['b', 'c', 'd', 'b', 'c'] as const)[i]!,
      content: `<button data-in type="button">${id}</button>`,
    }),
  ),
]);

const MANY_TILES: Tiles = {
  host: { cut: { tl: { w: 2, h: 1 }, tr: { w: 1, h: 2 }, br: { w: 2, h: 1 }, bl: { w: 1, h: 2 } } },
};

export const Many: StoryObj = {
  name: 'Several cuts',
  parameters: { docs: codeOf(() => pageCode(MANY, { cols: 7, tiles: MANY_TILES })) },
  render: live(() => {
    const out = facts();
    const made = box({
      html: MANY,
      sizes: true,
      options: { cols: 7, tiles: MANY_TILES },
      ready: (api) =>
        out.set(
          Object.fromEntries(
            Object.entries(api.info()!.items).map(([id, item]) => [
              `tile ${id}`,
              item.host ? `in a cut of ${item.host}` : 'separate',
            ]),
          ),
        ),
    });
    return {
      element: lab({ label: 'Several cuts', stage: [made.element], output: [out.element] }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    await waitFor(() =>
      expect(Object.values(api.info()!.items).filter((item) => item.host === 'host')).toHaveLength(4),
    );
    await expect(api.info()!.items['5']!.host).toBeNull();
    await expect(overlaps(el, api.info()!, MANY_TILES)).toEqual([]);
  },
};
