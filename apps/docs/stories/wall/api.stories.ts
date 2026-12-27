import type { WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { button, h, toggle } from '../../src/ui/index.ts';
import { object, wallArgTypes } from '../../src/argtypes.ts';
import { NINE, NINE_TILES, box, wallHtml } from './kit/box.ts';
import { codeOf } from './kit/code.ts';
import { eventLog } from './kit/log.ts';
import { ready } from './kit/play.ts';
import { resizable, shuffle } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/API',
  id: 'wall-api',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

interface PriorityArgs {
  useSet: boolean;
  set: number;
  useAttribute: boolean;
  attribute: number;
  useVariable: boolean;
  variable: number;
}

const flag = (description: string, category: string) => ({
  description,
  control: { type: 'boolean' as const },
  table: { category, type: { summary: 'boolean' } },
});
const pixels = (description: string, category: string, arg: string) => ({
  description,
  control: { type: 'range' as const, min: 0, max: 40, step: 1 },
  if: { arg, eq: true },
  table: { category, type: { summary: 'number', detail: 'px' } },
});

const sources = (args: PriorityArgs) => [
  { name: 'set()', on: args.useSet, value: args.set },
  { name: 'data-gap', on: args.useAttribute, value: args.attribute },
  { name: '--tk-gap', on: args.useVariable, value: args.variable },
  { name: 'default', on: true, value: 12 },
];

const priorityCode = (args: PriorityArgs) =>
  `<div data-wall${args.useAttribute ? ` data-gap="${args.attribute}"` : ''}${args.useVariable ? ` style="--tk-gap: ${args.variable}px"` : ''}>…</div>\n\n<script type="module">\n  stage.set({ gap: ${args.useSet ? args.set : 'undefined'} });\n  stage.refresh();\n</script>`;

export const Priority: StoryObj<PriorityArgs> = {
  name: 'Which source wins',
  args: { useSet: true, set: 4, useAttribute: true, attribute: 16, useVariable: true, variable: 28 },
  argTypes: {
    useSet: flag('Whether `gap` is passed through `set()`.', '1. set()'),
    set: pixels('Value for `set({ gap })`.', '1. set()', 'useSet'),
    useAttribute: flag('Whether the wall has `data-gap`.', '2. data-gap'),
    attribute: pixels('Value of `data-gap`.', '2. data-gap', 'useAttribute'),
    useVariable: flag('Whether `--tk-gap` is set.', '3. --tk-gap'),
    variable: pixels('Value of `--tk-gap`.', '3. --tk-gap', 'useVariable'),
  },
  parameters: { docs: codeOf<PriorityArgs>(priorityCode) },
  render: live<PriorityArgs>((args) => {
    const body = h('tbody');
    const table = h(
      'table',
      { class: 'lab-table' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Source'), h('th', {}, 'Value'), h('th', {}, 'Result'))),
      body,
    );
    const out = facts();
    const apply = (all: PriorityArgs) => {
      made.el.toggleAttribute('data-gap', all.useAttribute);
      if (all.useAttribute) made.el.dataset['gap'] = String(all.attribute);
      made.el.style.setProperty('--tk-gap', all.useVariable ? `${all.variable}px` : '12px');
      made.set({ gap: all.useSet ? all.set : undefined });
      const list = sources(all);
      const winner = list.find((one) => one.on)!;
      body.replaceChildren(
        ...list.map((one) =>
          h(
            'tr',
            {},
            h('td', {}, one.name),
            h('td', {}, one.on ? `${one.value} px` : 'not set'),
            h('td', {}, one === winner ? 'wins' : '—'),
          ),
        ),
      );
      out.set({ 'info().gap': made.wall?.info()?.gap ?? '—' });
    };
    const made = box({ html: wallHtml(NINE), options: { cols: 6 }, ready: () => apply(args) });
    return {
      element: lab({ label: 'Which source wins', stage: [table, made.element], output: [out.element] }),
      update: (_, all) => apply(all),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    await expect(api.info()!.gap).toBe(4);
    await expect(api.set({ gap: undefined }).info()!.gap).toBe(16);
    el.removeAttribute('data-gap');
    await expect(api.refresh().info()!.gap).toBe(28);
    el.dataset['gap'] = '16';
    await expect(api.set({ gap: 4 }).info()!.gap).toBe(4);
  },
};

export const Events: StoryObj<WallOptions> = {
  name: 'Live events',
  parameters: {
    docs: codeOf(
      () =>
        "for (const name of ['tk-layout', 'tk-break', 'tk-open', 'tk-order', 'tk-save', 'tk-rest', 'tk-error']) {\n  el.addEventListener(name, (event) => console.log(name, event.detail));\n}",
      'ts',
    ),
  },
  render: live<WallOptions>(() => {
    const log = eventLog();
    const made = box({ html: wallHtml(NINE), options: { tiles: NINE_TILES }, before: log.watch });
    const editing = toggle({ label: 'Editing', value: false, onChange: (on) => made.run((api) => api.edit(on)) });
    return {
      element: lab({
        label: 'Live events',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('load(): tk-order', () => made.run(shuffle), true),
            button(
              'set(): tk-layout',
              () => made.run((api) => api.set({ gap: api.info()!.gap === 12 ? 20 : 12 })),
              true,
            ),
            button(
              'cols: tk-break',
              () => made.run((api) => api.set({ cols: api.info()!.cols === 4 ? undefined : 4 })),
              true,
            ),
            button('open(): tk-open', () => made.run((api) => api.open(api.opened === 'd' ? null : 'd')), true),
            button(
              'areas: tk-error',
              () =>
                made.run((api) => api.set({ layout: 'areas', areas: {} }).set({ layout: undefined, areas: undefined })),
              true,
            ),
            editing.element,
          ),
          resizable(made.element),
        ],
        output: [log.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    const got: string[] = [];
    for (const name of ['tk-layout', 'tk-break', 'tk-open', 'tk-order', 'tk-save', 'tk-error'] as const)
      el.addEventListener(name, () => got.push(name));
    const cols = api.info()!.cols;
    api.set({ cols: cols + 1 }).set({ cols: undefined });
    await expect(got).toEqual(['tk-layout', 'tk-break', 'tk-layout', 'tk-break']);
    got.length = 0;
    const rows = api.info()!.rows;
    api.set({ layout: 'areas', areas: {} });
    await expect(got).toEqual(['tk-error']);
    await expect(api.info()!.rows).toBe(rows);
    api.set({ layout: undefined, areas: undefined });
    got.length = 0;
    const saved = api.save();
    api.load({ ...saved, order: [...saved.order].reverse() });
    await expect(got).toEqual(['tk-layout', 'tk-order']);
    api.load(saved);
    got.length = 0;
    api.open('d').open('d').open(null);
    await expect(got).toEqual(['tk-layout', 'tk-open', 'tk-layout', 'tk-open']);
  },
};

const { if: _inset, ...inset } = wallArgTypes.inset;
const { if: _seat, ...seat } = wallArgTypes.seat;
const { if: _cell, ...cell } = wallArgTypes.cell;
const { if: _rows, ...rows } = wallArgTypes.rows;

export const Options: StoryObj<WallOptions> = {
  name: 'All options',
  tags: ['!dev'],
  argTypes: {
    ...wallArgTypes,
    inset,
    seat,
    cell,
    rows,
    labels: object(
      'Language',
      'Texts for screen readers. You can pass only some of them.',
      'Partial<Labels>',
      'English',
    ),
  },
  render: live<WallOptions>((args) => {
    const made = box({ html: wallHtml(NINE), options: args });
    return { element: lab({ label: 'All options', stage: [made.element] }), update: made.set, destroy: made.destroy };
  }),
};
