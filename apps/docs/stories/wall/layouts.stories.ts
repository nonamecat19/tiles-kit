import type { LayoutName, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';
import { pickArgTypes } from '../../src/argtypes.ts';
import { button, facts, h, lab, live, uid } from '../../src/lab/index.ts';
import { NINE, box, tile, wallHtml } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { overlaps, ready } from './kit/play.ts';
import { figure, resizable, turn } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Layouts',
  id: 'wall-layouts',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const TILES = [
  ['3x1', 'a'],
  ['4x1', 'b'],
  ['1x1', 'c'],
  ['2x1', 'd'],
  ['2x1', 'a'],
  ['1x1', 'c'],
  ['3x2', 'd'],
  ['1x2', 'b'],
  ['2x2', 'c'],
] as const;
const WALL = wallHtml(TILES.map(([size, tone], i) => tile('abcdefghi'[i]!, { size, area: 'abcdefghi'[i]!, tone })));
const AREAS = { 4: ['aaaa', 'bbbc', 'bbbf', 'eedf', 'eegg', 'hhii'], 6: ['aaaacf', 'bbbddf', 'bbbeei', 'ggheei'] };

type Args = Pick<WallOptions, 'layout' | 'fill' | 'cols' | 'aspect' | 'rows' | 'cell'>;

const codeArgs = (args: Args): Record<string, unknown> =>
  args.layout === 'areas' ? { ...args, areas: AREAS } : { ...args };

export const Layout: StoryObj<Args> = {
  name: 'One wall, six layouts',
  args: { layout: 'dense', fill: false, cols: 6, aspect: 1, rows: 3, cell: 72 },
  argTypes: pickArgTypes('layout', 'fill', 'cols', 'aspect', 'rows', 'cell'),
  parameters: { docs: codeOf<Args>((args) => pageCode(WALL, codeArgs(args))) },
  render: live<Args>((args) => {
    const made = box({ html: WALL, sizes: true, options: { ...args, areas: AREAS } });
    const holder = h('div', { class: 'wk-rail', tabindex: 0, role: 'region', 'aria-label': 'Wall' }, made.element);
    return {
      element: lab({
        label: 'Layouts',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('Move the first three', () => made.run((api) => turn(api))),
          ),
          holder,
        ],
      }),
      update: made.set,
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, args, step }) => {
    const { el, api } = await ready(canvasElement);
    for (const layout of ['dense', 'flow', 'columns', 'rows', 'areas', 'rail'] as const) {
      await step(`${layout}: tiles do not overlap`, async () => {
        for (const fill of [false, true]) {
          api.set({ layout, fill });
          await expect(overlaps(el, api.info()!)).toEqual([]);
          await expect(api.info()!.missing).toEqual([]);
        }
      });
    }
    api.set({ layout: args.layout, fill: args.fill });
  },
};

const ABOUT: Record<LayoutName, string> = {
  dense: '`dense`: each tile takes the first free place from the top',
  flow: '`flow`: order is kept, holes are not filled',
  columns: '`columns`: a tile goes where the columns are shortest',
  rows: '`rows`: a row stretches to the full width and shares one height',
  areas: '`areas`: a plan made of letters',
  rail: '`rail`: a fixed number of rows, the wall grows to the right',
};

type Shared = Pick<WallOptions, 'fill' | 'gap'>;

export const All: StoryObj<Shared> = {
  name: 'All layouts side by side',
  args: { fill: false, gap: 8 },
  argTypes: pickArgTypes('fill', 'gap'),
  parameters: {
    docs: codeOf<Shared>(() =>
      (Object.keys(ABOUT) as LayoutName[])
        .map(
          (name) =>
            `<div data-wall data-layout="${name}"${name === 'areas' ? ' data-areas="6:aaaacf|bbbddf|bbbeei|ggheei"' : ''}>…</div>`,
        )
        .join('\n'),
    ),
  },
  render: live<Shared>((args) => {
    const all = (Object.keys(ABOUT) as LayoutName[]).map((layout) => ({
      layout,
      made: box({ html: WALL, options: { ...args, layout, cols: 6, areas: AREAS, rows: 4, cell: 44, r: 12 } }),
    }));
    return {
      element: lab({
        label: 'All layouts side by side',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('Move the first three', () => all.forEach(({ made }) => made.run((api) => turn(api)))),
          ),
          h(
            'div',
            { class: 'wk-grid wk-small' },
            ...all.map(({ layout, made }) =>
              figure(
                ABOUT[layout],
                layout === 'rail'
                  ? h('div', { class: 'wk-rail', tabindex: 0, role: 'region', 'aria-label': 'rail' }, made.element)
                  : made.element,
              ),
            ),
          ),
        ],
      }),
      update: (changed) => all.forEach(({ made }) => made.set(changed)),
      destroy: () => all.forEach(({ made }) => made.destroy()),
    };
  }),
  play: async ({ canvasElement }) => {
    for (let i = 0; i < 6; i++) {
      const { el, api } = await ready(canvasElement, i);
      await expect(overlaps(el, api.info()!)).toEqual([]);
    }
  },
};

const PLAN = '4:aabb|aabc|ddcc;6:aaabbb|aaabcc|dddccc';
const PLAN_WALL = wallHtml(
  [
    tile('news', { area: 'a', tone: 'a', content: '<div data-in>a</div>' }),
    tile('mail', { area: 'b', tone: 'b', content: '<div data-in>b</div>' }),
    tile('map', { area: 'c', tone: 'c', content: '<div data-in>c</div>' }),
    tile('chat', { area: 'd', tone: 'd', content: '<div data-in>d</div>' }),
  ],
  `data-layout="areas" data-areas="${PLAN}"`,
);

export const Areas: StoryObj = {
  name: 'A plan made of letters',
  parameters: { docs: codeOf(() => pageCode(PLAN_WALL)) },
  render: live(() => {
    const id = uid('areas');
    const error = h('p', { class: 'wk-bad', role: 'status' });
    const out = facts();
    const made = box({
      html: PLAN_WALL,
      sizes: true,
      before(el) {
        el.addEventListener('tk-error', (event) => {
          event.preventDefault();
          error.textContent = (event as CustomEvent<{ error: Error }>).detail.error.message;
        });
        el.addEventListener('tk-layout', (event) => {
          const info = (event as CustomEvent<{ cols: number; missing: string[] }>).detail;
          error.textContent = '';
          out.set({ 'columns in the plan': info.cols, 'no place (missing)': info.missing.join(', ') || 'none' });
        });
      },
    });
    const input = h('textarea', { id, class: 'wk-area', spellcheck: 'false', rows: 5 });
    const write = (text: string) => {
      input.value = text;
      made.el.dataset['areas'] = text;
    };
    input.value = PLAN;
    input.addEventListener('input', () => {
      made.el.dataset['areas'] = input.value;
    });
    return {
      element: lab({
        label: 'A plan made of letters',
        controls: [
          h('div', { class: 'lab-field' }, h('label', { for: id }, 'data-areas'), input),
          h(
            'div',
            { class: 'lab-row' },
            button('Starting plan', () => write(PLAN), true),
            button('Cut', () => write('4:aabb|aabb|accc|dccc'), true),
            button('Impossible area', () => write('4:abab|ccdd'), true),
            button('Without d', () => write('4:aabb|aabb|cccc'), true),
          ),
          error,
        ],
        stage: [resizable(made.element)],
        output: [out.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    const input = canvasElement.querySelector('textarea')!;
    const status = canvasElement.querySelector('.wk-bad')!;
    await fireEvent.input(input, { target: { value: '4:aabb|ccdd' } });
    await waitFor(() => expect(api.info()!.rows).toBe(2));
    await expect(status.textContent).toBe('');
    const before = JSON.stringify(api.info());
    await fireEvent.input(input, { target: { value: '4:abab|ccdd' } });
    await waitFor(() => expect(status).toHaveTextContent('must be a rectangle'));
    await expect(JSON.stringify(api.info())).toBe(before);
    await fireEvent.input(input, { target: { value: PLAN } });
    await waitFor(() => expect(status.textContent).toBe(''));
    await expect(el.dataset['areas']).toBe(PLAN);
  },
};

const RAIL = `<div style="overflow-x: auto" tabindex="0" role="region" aria-label="Rail">\n${wallHtml(NINE, 'data-layout="rail" data-rows="3" data-cell="150"')}\n</div>`;

export const Rail: StoryObj<Pick<WallOptions, 'rows' | 'cell' | 'aspect'>> = {
  name: 'Horizontal rail',
  args: { rows: 3, cell: 150, aspect: 1 },
  argTypes: (() => {
    const { rows, cell, aspect } = pickArgTypes('rows', 'cell', 'aspect');
    const { if: _a, ...rowsDoc } = rows;
    const { if: _b, ...cellDoc } = cell;
    return { rows: rowsDoc, cell: cellDoc, aspect };
  })(),
  parameters: { docs: codeOf(() => pageCode(RAIL)) },
  render: live<Pick<WallOptions, 'rows' | 'cell' | 'aspect'>>((args) => {
    const made = box({ html: RAIL, sizes: true, options: args });
    return {
      element: lab({ label: 'Horizontal rail', stage: [made.element] }),
      update: made.set,
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, args }) => {
    const { el, api } = await ready(canvasElement);
    await expect(api.info()!.rows).toBe(args.rows);
    await expect(parseFloat(el.style.minWidth)).toBeCloseTo(api.info()!.width, 0);
  },
};
