import type { Corner, Nest, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { choice, pickArgTypes, range } from '../../src/argtypes.ts';
import { facts, h, lab, live } from '../../src/lab/index.ts';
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
    tile('host', { size: '4x3', cut: `${corner}:${w}x${high}`, tone: 'a', content: '<div data-in>host</div>' }),
    tile('guest', {
      size: '1x1',
      ...(guest ? { slot: 'host' } : {}),
      tone: 'b',
      content: '<button data-in type="button">guest</button>',
    }),
    tile('c', { size: '2x1', tone: 'c' }),
    tile('d', { size: '2x2', tone: 'd' }),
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
        made.el.querySelector<HTMLElement>('[data-tile="host"]')!.dataset['cut'] = `${all.corner}:${all.w}x${all.h}`;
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
  tile('host', { size: '4x3', plain: '3x2', cut: 'br:2x1', tone: 'a', content: '<div data-in>host</div>' }),
  tile('guest', {
    size: '2x1',
    plain: '1x2',
    slot: 'host',
    tone: 'b',
    content: '<button data-in type="button">guest</button>',
  }),
  tile('c', { size: '2x1', tone: 'c' }),
  tile('d', { size: '2x1', tone: 'd' }),
]);

const CAPTIONS: Record<Nest, string> = {
  cut: '`cut`: the guest sits in the cut, with a seam between them',
  inset: '`inset`: the host is whole, the guest lies on top of it',
  plain: '`plain`: no cuts or guests, `data-size-plain` applies',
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
  parameters: { docs: codeOf<ModeArgs>((args) => pageCode(MODES, { cols: 4, nest: 'inset', ...args })) },
  render: live<ModeArgs>((args) => {
    const all = (['cut', 'inset', 'plain'] as const).map((nest) => ({
      nest,
      made: box({ html: MODES, sizes: true, options: { cols: 4, nest, ...args } }),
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
    size: '6x4',
    cut: 'tl:2x1 tr:1x2 br:2x1 bl:1x2',
    tone: 'a',
    content: '<div data-in style="align-items:center;justify-content:center">four cuts</div>',
  }),
  ...['1', '2', '3', '4', '5'].map((id, i) =>
    tile(id, {
      size: '1x1',
      slot: 'host',
      tone: (['b', 'c', 'd', 'b', 'c'] as const)[i]!,
      content: `<button data-in type="button">${id}</button>`,
    }),
  ),
]);

export const Many: StoryObj = {
  name: 'Several cuts',
  parameters: { docs: codeOf(() => pageCode(MANY, { cols: 7 })) },
  render: live(() => {
    const out = facts();
    const made = box({
      html: MANY,
      sizes: true,
      options: { cols: 7 },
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
    await expect(overlaps(el, api.info()!)).toEqual([]);
  },
};
