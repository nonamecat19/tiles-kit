import { BREAKS, columnsFor } from '@tiles-kit/core';
import type { TileSize, Tiles, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { object, pickArgTypes, range } from '../../src/argtypes.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { h, segment } from '../../src/ui/index.ts';
import { NINE, NINE_TILES, box, tile, wallHtml } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { ready, tileOf } from './kit/play.ts';
import { resizable } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Sizes and breakpoints',
  id: 'wall-sizes',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const WALL = wallHtml(NINE);

export const Breaks: StoryObj<Pick<WallOptions, 'cols' | 'breaks'>> = {
  name: 'Columns and width',
  args: { breaks: { ...BREAKS } },
  argTypes: pickArgTypes('cols', 'breaks'),
  parameters: { docs: codeOf<WallOptions>((args) => pageCode(WALL, { ...args, tiles: NINE_TILES })) },
  render: live<Pick<WallOptions, 'cols' | 'breaks'>>((args) => {
    const out = facts({ width: '—', columns: '—', cell: '—' });
    const made = box({
      html: WALL,
      sizes: true,
      options: { ...args, tiles: NINE_TILES },
      before: (el) =>
        el.addEventListener('tk-layout', () => {
          const info = made.wall?.info();
          if (info)
            out.set({ width: `${Math.round(info.width)} px`, columns: info.cols, cell: `${info.cell.toFixed(1)} px` });
        }),
      ready: (api) => {
        const info = api.info()!;
        out.set({ width: `${Math.round(info.width)} px`, columns: info.cols, cell: `${info.cell.toFixed(1)} px` });
      },
    });
    const frame = resizable(made.element);
    const width = segment({
      label: 'Container width',
      value: 'full',
      options: [
        { value: 'full', label: 'Full' },
        { value: '900', label: '900 px' },
        { value: '640', label: '640 px' },
        { value: '340', label: '340 px' },
      ],
      onChange: (value) => {
        frame.style.width = value === 'full' ? '100%' : `${value}px`;
      },
    });
    return {
      element: lab({ label: 'Columns and width', stage: [width.element, frame], output: [out.element] }),
      update: made.set,
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, args }) => {
    const { el, api } = await ready(canvasElement);
    const frame = canvasElement.querySelector<HTMLElement>('.wk-resize')!;
    frame.style.width = '340px';
    await waitFor(() => expect(api.info()!.cols).toBe(4));
    await expect(api.info()!.items['a']!.w).toBe(2);
    await expect(tileOf(el, 'a').querySelector('.wb-size')).toHaveTextContent('2×2');
    frame.style.width = '100%';
    await waitFor(() => expect(api.info()!.cols).toBe(args.cols ?? columnsFor(api.info()!.width, args.breaks)));
  },
};

interface SizeArgs {
  a: TileSize;
  b: TileSize;
  cols: number;
}

const SIZED = wallHtml([
  tile('a', { tone: 'a' }),
  tile('b', { tone: 'b' }),
  tile('c', { w: 2, h: 1, tone: 'c' }),
  tile('d', { w: 1, h: 1, tone: 'd' }),
  tile('e', { w: 1, h: 1, tone: 'c' }),
]);

const sizesOf = ({ a, b }: SizeArgs): Tiles => ({ a: { size: a }, b: { size: b } });

const size = (description: string) => object('Tiles', description, '{ w, h, upTo? }');

export const Size: StoryObj<SizeArgs> = {
  name: 'Size for a number of columns',
  args: {
    a: { w: 4, h: 2, upTo: { 4: { w: 2, h: 2 }, 6: { w: 3, h: 2 } } },
    b: { w: 2, h: 2, upTo: { 4: { w: 2, h: 1 } } },
    cols: 8,
  },
  argTypes: {
    a: size('`size` of tile A.'),
    b: size('`size` of tile B.'),
    cols: range('Wall', 'Number of columns.', [1, 12, 1]),
  },
  parameters: {
    docs: codeOf<SizeArgs>((args) => pageCode(SIZED, { cols: args.cols, tiles: sizesOf(args) })),
  },
  render: live<SizeArgs>((args) => {
    const made = box({ html: SIZED, sizes: true, options: { cols: args.cols, tiles: sizesOf(args) } });
    return {
      element: lab({ label: 'Size for a number of columns', stage: [made.element] }),
      update: (_, all) => made.set({ cols: all.cols, tiles: sizesOf(all) }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, args }) => {
    const { api } = await ready(canvasElement);
    for (const [cols, w] of [
      [8, 4],
      [6, 3],
      [5, 3],
      [4, 2],
      [1, 1],
    ] as const) {
      api.set({ cols });
      await expect(api.info()!.items['a']!.w).toBe(w);
    }
    api.set({ cols: args.cols });
  },
};

export const Aspect: StoryObj<Pick<WallOptions, 'aspect' | 'gap'>> = {
  name: 'Cell proportions',
  args: { aspect: 0.7, gap: 12 },
  argTypes: pickArgTypes('aspect', 'gap'),
  parameters: { docs: codeOf<WallOptions>((args) => pageCode(WALL, { ...args, tiles: NINE_TILES })) },
  render: live<Pick<WallOptions, 'aspect' | 'gap'>>((args) => {
    const made = box({ html: WALL, sizes: true, options: { ...args, tiles: NINE_TILES } });
    return {
      element: lab({ label: 'Cell proportions', stage: [h('div', {}, made.element)] }),
      update: made.set,
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, args }) => {
    const info = (await ready(canvasElement)).api.info()!;
    await expect(info.cellHeight / info.cell).toBeCloseTo(args.aspect!, 5);
  },
};
