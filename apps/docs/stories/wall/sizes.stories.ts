import { BREAKS, columnsFor } from '@tiles-kit/core';
import type { WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { pickArgTypes, range } from '../../src/argtypes.ts';
import { facts, h, lab, live, segment } from '../../src/lab/index.ts';
import { NINE, box, tile, wallHtml } from './kit/box.ts';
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
  parameters: { docs: codeOf<WallOptions>((args) => pageCode(WALL, args as Record<string, unknown>)) },
  render: live<Pick<WallOptions, 'cols' | 'breaks'>>((args) => {
    const out = facts({ width: '—', columns: '—', cell: '—' });
    const made = box({
      html: WALL,
      sizes: true,
      options: args,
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
  a: string;
  b: string;
  cols: number;
}

const sized = (args: SizeArgs) =>
  wallHtml([
    tile('a', { size: args.a, tone: 'a' }),
    tile('b', { size: args.b, tone: 'b' }),
    tile('c', { size: '2x1', tone: 'c' }),
    tile('d', { size: '1x1', tone: 'd' }),
    tile('e', { size: '1x1', tone: 'c' }),
  ]);

const text = (description: string) => ({
  description,
  control: { type: 'text' as const },
  table: { category: 'Markup', type: { summary: 'string' } },
});

export const Size: StoryObj<SizeArgs> = {
  name: 'data-size syntax',
  args: { a: '4x2 6:3x2 4:2x2', b: '2x2 4:2x1', cols: 8 },
  argTypes: {
    a: text('`data-size` of tile A.'),
    b: text('`data-size` of tile B.'),
    cols: range('Wall', 'Number of columns.', [1, 12, 1]),
  },
  parameters: { docs: codeOf<SizeArgs>((args) => pageCode(sized(args), { cols: args.cols })) },
  render: live<SizeArgs>((args) => {
    const made = box({ html: sized(args), sizes: true, options: { cols: args.cols } });
    return {
      element: lab({ label: 'data-size syntax', stage: [made.element] }),
      update(changed) {
        for (const id of ['a', 'b'] as const) {
          const value = changed[id];
          if (value !== undefined) made.el.querySelector<HTMLElement>(`[data-tile="${id}"]`)!.dataset['size'] = value;
        }
        if (changed.cols !== undefined) made.set({ cols: changed.cols });
      },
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
  parameters: { docs: codeOf<WallOptions>((args) => pageCode(WALL, args as Record<string, unknown>)) },
  render: live<Pick<WallOptions, 'aspect' | 'gap'>>((args) => {
    const made = box({ html: WALL, sizes: true, options: args });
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
