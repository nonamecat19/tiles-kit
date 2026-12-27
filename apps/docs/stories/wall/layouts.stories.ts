import type { AreaGrid, LayoutName, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { pickArgTypes } from '../../src/argtypes.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { button, codeBlock, h, literal } from '../../src/ui/index.ts';
import { NINE, box, tile, wallHtml } from './kit/box.ts';
import { codeOf, pageCode, scriptCode } from './kit/code.ts';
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
  [3, 1, 'a'],
  [4, 1, 'b'],
  [1, 1, 'c'],
  [2, 1, 'd'],
  [2, 1, 'a'],
  [1, 1, 'c'],
  [3, 2, 'd'],
  [1, 2, 'b'],
  [2, 2, 'c'],
] as const;
const WALL = wallHtml(TILES.map(([w, h, tone], i) => tile('abcdefghi'[i]!, { w, h, tone })));
const letters = (...rows: string[]): AreaGrid => rows.map((row) => [...row]);
const AREAS = {
  4: letters('aaaa', 'bbbc', 'bbbf', 'eedf', 'eegg', 'hhii'),
  6: letters('aaaacf', 'bbbddf', 'bbbeei', 'ggheei'),
};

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
  areas: '`areas`: a plan made of tile names',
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
        .map((name) => `<div data-wall data-layout="${name}">…</div>`)
        .concat('', scriptCode({ layout: 'areas', areas: { 6: AREAS[6] } }))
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

const PLAN_WALL = wallHtml([
  tile('news', { tone: 'a', content: '<div data-in>news</div>' }),
  tile('mail', { tone: 'b', content: '<div data-in>mail</div>' }),
  tile('map', { tone: 'c', content: '<div data-in>map</div>' }),
  tile('chat', { tone: 'd', content: '<div data-in>chat</div>' }),
]);

const PLANS = {
  Rectangles: [
    ['news', 'news', 'mail', 'mail'],
    ['news', 'news', 'mail', 'mail'],
    ['chat', 'map', 'map', 'map'],
  ],
  'With a cut': [
    ['news', 'news', 'mail', 'mail'],
    ['news', 'news', 'mail', 'map'],
    ['chat', 'chat', 'chat', 'chat'],
  ],
  'With an empty cell': [
    ['news', 'news', 'mail', 'mail'],
    ['news', 'news', null, 'map'],
    ['chat', 'chat', 'chat', 'map'],
  ],
  'Without chat': [
    ['news', 'news', 'mail', 'mail'],
    ['news', 'news', 'mail', 'mail'],
    ['map', 'map', 'map', 'map'],
  ],
  'Impossible area': [
    ['news', 'mail', 'news', 'mail'],
    ['map', 'map', 'chat', 'chat'],
  ],
} satisfies Record<string, AreaGrid>;
type PlanName = keyof typeof PLANS;
const START: PlanName = 'With a cut';

const planCode = (name: PlanName): string => {
  const rows = PLANS[name].map((row) => `      ${literal(row)},\n`).join('');
  return `wall(el, {\n  layout: 'areas',\n  areas: {\n    4: [\n${rows}    ],\n  },\n});`;
};

export const Areas: StoryObj = {
  name: 'A plan made of tile names',
  parameters: { docs: codeOf(() => planCode(START), 'ts') },
  render: live(() => {
    const error = h('p', { class: 'wk-bad', role: 'status' });
    const out = facts();
    const code = codeBlock({ label: 'Plan', text: planCode(START) });
    const made = box({
      html: PLAN_WALL,
      sizes: true,
      options: { layout: 'areas', areas: { 4: PLANS[START] } },
      before(el) {
        el.addEventListener('tk-error', (event) => {
          event.preventDefault();
          error.textContent = event.detail.error.message;
        });
        el.addEventListener('tk-layout', ({ detail }) => {
          error.textContent = '';
          out.set({ 'columns in the plan': detail.cols, 'no place (missing)': detail.missing.join(', ') || 'none' });
        });
      },
    });
    const show = (name: PlanName) => {
      made.set({ areas: { 4: PLANS[name] } });
      code.set(planCode(name));
    };
    return {
      element: lab({
        label: 'A plan made of tile names',
        controls: [
          h(
            'div',
            { class: 'lab-row' },
            ...(Object.keys(PLANS) as PlanName[]).map((name) => button(name, () => show(name), true)),
          ),
          error,
        ],
        stage: [resizable(made.element)],
        output: [out.element, code.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { api } = await ready(canvasElement);
    const status = canvasElement.querySelector('.wk-bad')!;
    const press = (name: PlanName) => userEvent.click(within(canvasElement).getByRole('button', { name }));
    await press('Without chat');
    await waitFor(() => expect(api.info()!.missing).toEqual(['chat']));
    await expect(status.textContent).toBe('');
    const before = JSON.stringify(api.info());
    await press('Impossible area');
    await waitFor(() => expect(status).toHaveTextContent('must be a rectangle'));
    await expect(JSON.stringify(api.info())).toBe(before);
    await press(START);
    await waitFor(() => expect(status.textContent).toBe(''));
    await expect(api.info()).toMatchObject({ rows: 3, missing: [] });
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
