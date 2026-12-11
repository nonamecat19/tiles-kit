import { offset, outline, pack, parseAreas, parseCuts, parseSize } from '@tiles-kit/core';
import type { Corner, Item, LayoutName, PackOptions, Placed } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import {
  button,
  canvas,
  codeBlock,
  facts,
  group,
  h,
  lab,
  live,
  s,
  segment,
  slider,
  textField,
  toggle,
} from '../../src/lab/index.ts';
import { fact, setRange } from '../../src/lab/play.ts';
import { sample } from './sample.ts';

interface Args {
  layout: LayoutName;
  cols: number;
  fill: boolean;
  rows: number;
  areas: string;
}

interface Row {
  id: string;
  size: string;
  cut: string;
  slot: string;
  area: string;
}

const NAMES: readonly LayoutName[] = ['dense', 'flow', 'columns', 'rows', 'areas', 'rail'];
const ABOUT: Record<LayoutName, string> = {
  dense: 'Each tile takes the first free spot from the top. A smaller tile can fill a hole before a larger one.',
  flow: 'Tiles follow the list order. The next tile never goes back, so holes remain.',
  columns: 'A tile goes where the columns are currently shortest.',
  rows: 'A row fills from left to right. The leftover width is shared among its tiles, and the row has one height.',
  areas:
    'A plan made of letters sets the places. The area field of a tile says which letter it takes. A tile without an area is not placed on the wall.',
  rail: 'The number of rows is fixed and the wall grows to the right. Here the columns slider only affects which size is picked.',
};
const START: readonly Row[] = [
  { id: 'sound', size: '4x3 4:4x2', cut: 'br:2x1', slot: '', area: 'a' },
  { id: 'volume', size: '2x1', cut: '', slot: 'sound', area: '' },
  { id: 'light', size: '2x2', cut: '', slot: '', area: 'b' },
  { id: 'window', size: '2x3 4:2x2', cut: '', slot: '', area: 'c' },
  { id: 'door', size: '3x1 4:2x1', cut: '', slot: '', area: 'd' },
  { id: 'camera', size: '2x2', cut: '', slot: '', area: '' },
  { id: 'time', size: '1x1', cut: '', slot: '', area: '' },
];
const PLAN = '4: aabb|aabb|ccdd; 8: aaaabbcc|aaaabbcc|aaddddcc';

const meta: Meta<Args> = {
  title: 'Core/Layouts',
  id: 'core-layouts',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
  args: { layout: 'dense', cols: 8, fill: false, rows: 4, areas: PLAN },
  argTypes: {
    layout: choice('Parameters', 'How tiles are placed.', NAMES, 'dense'),
    cols: range('Parameters', 'Number of columns.', [1, 16, 1]),
    fill: flag(
      'Parameters',
      'Stretches tiles into free cells to the right and below. Does not apply to `rail`.',
      false,
    ),
    rows: range('Parameters', 'Number of rows for `rail`.', [1, 8, 1], 4),
    areas: {
      description: 'Plan for `areas` in the `data-areas` notation. `parseAreas` reads it.',
      control: { type: 'text' },
      table: { category: 'Parameters', type: { summary: 'string' } },
    },
  },
};

export default meta;

const CELL = 72;
const GAP = 8;
const R = 14;
const at = (n: number) => n * (CELL + GAP);

function tilePath(item: Placed): string {
  const cut = Object.fromEntries(
    Object.entries(item.cut).map(([corner, size]) => [
      corner as Corner,
      [at(size[0]), at(size[1]), offset(R, GAP), GAP] as const,
    ]),
  );
  return outline({
    W: at(item.w) - GAP,
    H: at(item.h) - GAP,
    r: { tl: R, tr: R, br: R, bl: R },
    cut,
    mouth: R,
    x: at(item.x),
    y: at(item.y),
  });
}

const toItem = (row: Row, cols: number): Item => {
  const [w, high] = parseSize(row.size, cols);
  return { id: row.id, w, h: high, cut: parseCuts(row.cut), slot: row.slot || undefined, area: row.area || undefined };
};

export const Lab: StoryObj<Args> = {
  name: 'Lab',
  render: live<Args>((args) => {
    const state = { ...args };
    let tiles: Row[] = START.map((row) => ({ ...row }));
    let added = 0;
    const view = canvas({ label: 'Wall cells and tiles', width: 640, height: 320 });
    const about = h('p', { class: 'lab-note' });
    const problem = h('p', { class: 'lab-note lab-problem', role: 'status' });
    const readout = facts();
    const call = codeBlock({ label: 'Call' });
    const result = codeBlock({ label: 'board.items' });
    const body = h('tbody');
    const change = (next: Partial<Args>) => {
      Object.assign(state, next);
      paint();
    };
    const layout = segment<LayoutName>({
      label: 'layout',
      value: state.layout,
      options: NAMES,
      onChange: (value) => change({ layout: value }),
    });
    const cols = slider({
      label: 'Columns (cols)',
      value: state.cols,
      min: 1,
      max: 16,
      onInput: (value) => change({ cols: value }),
    });
    const rows = slider({
      label: 'Rows (rows)',
      value: state.rows,
      min: 1,
      max: 8,
      onInput: (value) => change({ rows: value }),
    });
    const fill = toggle({
      label: 'Fill holes (fill)',
      value: state.fill,
      onChange: (value) => change({ fill: value }),
    });
    const areas = textField({
      label: 'Plan (areas)',
      value: state.areas,
      onInput: (value) => change({ areas: value }),
    });

    const listTiles = () => {
      const KEYS = [
        ['size', 'data-size'],
        ['cut', 'data-cut'],
        ['slot', 'data-slot'],
        ['area', 'data-area'],
      ] as const;
      body.replaceChildren(
        ...tiles.map((row) =>
          h(
            'tr',
            {},
            h('td', {}, row.id),
            ...KEYS.map(([key, label]) =>
              h(
                'td',
                {},
                textField({
                  label: `${label} for "${row.id}"`,
                  value: row[key],
                  hideLabel: true,
                  onInput: (value) => {
                    row[key] = value.trim();
                    paint();
                  },
                }).element,
              ),
            ),
            h(
              'td',
              {},
              h(
                'button',
                {
                  type: 'button',
                  class: 'lab-button lab-quiet',
                  'aria-label': `Remove "${row.id}"`,
                  click: () => {
                    tiles = tiles.filter((other) => other !== row);
                    listTiles();
                    paint();
                  },
                },
                'Remove',
              ),
            ),
          ),
        ),
      );
    };

    function paint() {
      layout.set(state.layout);
      cols.set(state.cols);
      rows.set(state.rows);
      fill.set(state.fill);
      if (areas.get() !== state.areas) areas.set(state.areas);
      rows.element.hidden = state.layout !== 'rail';
      areas.element.hidden = state.layout !== 'areas';
      about.textContent = ABOUT[state.layout];
      const options: PackOptions = {
        layout: state.layout,
        fill: state.fill,
        rows: state.rows,
        areas: parseAreas(state.areas),
      };
      const items = tiles.map((row) => toItem(row, state.cols));
      try {
        const board = pack(items, state.cols, options);
        problem.textContent = '';
        view.view(-GAP, -GAP, Math.max(at(board.cols), at(3)) + GAP, Math.max(at(board.rows), at(1)) + GAP);
        const free: Element[] = [];
        for (let y = 0; y < board.rows; y++) {
          for (let x = 0; x < board.cols; x++) {
            if (board.at(x, y) !== undefined) continue;
            free.push(
              s('rect', { class: 'lab-dash', x: at(x), y: at(y), width: CELL, height: CELL, rx: 6 }),
              s(
                'text',
                { class: 'lab-coord', x: at(x) + CELL / 2, y: at(y) + CELL / 2 + 5, 'text-anchor': 'middle' },
                `${x}, ${y}`,
              ),
            );
          }
        }
        view.draw(
          ...free,
          ...board.items.flatMap((item) => [
            s('path', { class: item.host === undefined ? 'lab-tile' : 'lab-tile-other', d: tilePath(item) }),
            s(
              'text',
              { x: at(item.x) + 12, y: at(item.y) + 6, dy: '1.2em' },
              item.w === 1 && item.id.length > 8 ? `${item.id.slice(0, 7)}…` : item.id,
            ),
            s(
              'text',
              { class: 'lab-coord', x: at(item.x) + 12, y: at(item.y) + 6, dy: '2.7em' },
              `${item.x}, ${item.y}`,
            ),
          ]),
        );
        const total = board.cols * board.rows;
        const empty = free.length / 2;
        readout.set({
          Columns: board.cols,
          Rows: board.rows,
          'Free cells': `${empty} of ${total}`,
          'Not placed (missing)': board.missing.join(', ') || 'none',
        });
        result.set(board.items.map((item) => JSON.stringify(item)).join('\n'));
      } catch (error) {
        problem.textContent = (error as Error).message;
        view.draw();
        readout.set({ Columns: '–', Rows: '–', 'Free cells': '–', 'Not placed (missing)': '–' });
        result.set('');
      }
      const extra = [
        `layout: '${state.layout}'`,
        state.fill && state.layout !== 'rail' ? 'fill: true' : '',
        state.layout === 'rail' ? `rows: ${state.rows}` : '',
        state.layout === 'areas' ? `areas: parseAreas('${state.areas}')` : '',
      ].filter(Boolean);
      call.set(`const cols = ${state.cols};
const items = [
${tiles
  .map((row) => {
    const parts = [`id: '${row.id}'`, `w: parseSize('${row.size}', cols)[0]`, `h: parseSize('${row.size}', cols)[1]`];
    if (row.cut) parts.push(`cut: parseCuts('${row.cut}')`);
    if (row.slot) parts.push(`slot: '${row.slot}'`);
    if (row.area) parts.push(`area: '${row.area}'`);
    return `  { ${parts.join(', ')} },`;
  })
  .join('\n')}
];

const board = pack(items, cols, { ${extra.join(', ')} });`);
    }
    const add = () => {
      tiles.push({ id: `new ${++added}`, size: '2x1', cut: '', slot: '', area: '' });
      listTiles();
      paint();
    };
    const reset = () => {
      tiles = START.map((row) => ({ ...row }));
      added = 0;
      listTiles();
      paint();
    };
    listTiles();
    paint();
    return {
      element: lab({
        label: 'Layouts',
        controls: [layout.element, cols.element, rows.element, fill.element, areas.element],
        stage: [about, view.element, problem, readout.element],
        output: [
          group(
            'Tiles',
            h(
              'div',
              { class: 'lab-scroll', tabindex: 0, role: 'region', 'aria-label': 'List of tiles' },
              h(
                'table',
                { class: 'lab-table lab-tiles' },
                h(
                  'thead',
                  {},
                  h(
                    'tr',
                    {},
                    ...['Tile', 'data-size', 'data-cut', 'data-slot', 'data-area', 'Action'].map((name) =>
                      h('th', { scope: 'col' }, name),
                    ),
                  ),
                ),
                body,
              ),
            ),
            h('div', { class: 'lab-row' }, button('Add a tile', add), button('Restore the initial tiles', reset, true)),
          ),
          call.element,
          result.element,
        ],
      }),
      update: change,
    };
  }),
  play: async ({ canvasElement }) => {
    const pick = (name: string) => canvasElement.querySelector<HTMLInputElement>(`input[value='${name}']`)!.click();
    for (const name of NAMES) {
      pick(name);
      for (const cols of name === 'areas' ? [4, 8] : [3, 4, 8, 12]) {
        setRange(canvasElement, 'Columns (cols)', cols);
        const taken = new Set<string>();
        const items = canvasElement
          .querySelectorAll('.lab-code code')[1]!
          .textContent!.split('\n')
          .map((line) => JSON.parse(line) as Placed);
        await expect(items.length).toBeGreaterThan(3);
        for (const item of items) {
          const holes = Object.entries(item.cut);
          for (let y = 0; y < item.h; y++) {
            for (let x = 0; x < item.w; x++) {
              if (
                holes.some(
                  ([c, [w, high]]) =>
                    (c[1] === 'l' ? x < w : x >= item.w - w) && (c[0] === 't' ? y < high : y >= item.h - high),
                )
              )
                continue;
              const cell = `${item.x + x},${item.y + y}`;
              if (taken.has(cell)) throw new Error(`${name}, ${cols}: cell ${cell} is taken twice`);
              taken.add(cell);
            }
          }
        }
      }
    }
    pick('dense');
    setRange(canvasElement, 'Columns (cols)', 8);
    await expect(fact(canvasElement, 'Not placed (missing)')).toBe('none');
  },
};

export const Size: StoryObj = {
  name: 'Size notation',
  args: {},
  argTypes: {},
  parameters: { controls: { disable: true } },
  render: live(() => {
    const cols = slider({ label: 'Columns', value: 8, min: 1, max: 16, onInput: () => paint() });
    const text = textField({ label: 'data-size', value: '6x3 4:4x2', onInput: () => paint() });
    const readout = facts();
    const body = h('tbody');
    const strip = canvas({ label: 'Tile on the grid', width: 640, height: 200 });
    const call = codeBlock({ label: 'Call' });
    function paint() {
      const n = cols.get();
      const best = parseSize(text.get(), n);
      const parts = text.get().trim().split(/\s+/).filter(Boolean);
      const limits = parts.map((part) => /^(?:(\d+):)?(\d+)x(\d+)$/.exec(part));
      const fits = limits
        .map((m) => (m ? (m[1] ? Number(m[1]) : Infinity) : NaN))
        .map((limit) => (n <= limit ? limit : NaN));
      const lowest = Math.min(...fits.filter((limit) => !Number.isNaN(limit)));
      const chosen = fits.lastIndexOf(lowest);
      body.replaceChildren(
        ...parts.map((part, i) => {
          const m = limits[i];
          const why = !m
            ? 'Notation not recognized'
            : i === chosen
              ? 'Chosen'
              : Number.isNaN(fits[i])
                ? `Does not apply: more than ${m[1]} columns`
                : 'Fits, but a more specific entry exists';
          const rule = !m ? '–' : m[1] ? `up to ${m[1]} columns` : 'any number of columns';
          return h(
            'tr',
            { 'data-on': i === chosen },
            h('td', {}, part),
            h('td', {}, rule),
            h('td', {}, m ? `${m[2]} by ${m[3]}` : '–'),
            h('td', {}, why),
          );
        }),
      );
      const w = Math.min(best[0], n);
      const cell = Math.min(CELL, 640 / n - GAP);
      const rows = Math.max(best[1], 1);
      const step = cell + GAP;
      strip.view(-GAP, -GAP, Math.max(640, n * step) + GAP, rows * step + GAP);
      strip.draw(
        ...Array.from({ length: n * rows }, (_, i) =>
          s('rect', {
            class: 'lab-dash',
            x: (i % n) * step,
            y: Math.floor(i / n) * step,
            width: cell,
            height: cell,
            rx: 4,
          }),
        ),
        s('path', {
          class: 'lab-tile',
          d: outline({ W: w * step - GAP, H: best[1] * step - GAP, r: { tl: 10, tr: 10, br: 10, bl: 10 } }),
        }),
      );
      readout.set({ Result: `${best[0]} by ${best[1]}`, 'On the wall': `${w} by ${best[1]}` });
      call.set(`parseSize('${text.get()}', ${n});`);
    }
    paint();
    return {
      element: lab({
        label: 'Size notation',
        controls: [text.element, cols.element],
        stage: [
          strip.element,
          readout.element,
          h(
            'div',
            { class: 'lab-scroll', tabindex: 0, role: 'region', 'aria-label': 'Notation breakdown' },
            h(
              'table',
              { class: 'lab-table' },
              h(
                'thead',
                {},
                h(
                  'tr',
                  {},
                  ...['Entry', 'When it applies', 'Size', 'Outcome'].map((name) => h('th', { scope: 'col' }, name)),
                ),
              ),
              body,
            ),
          ),
          call.element,
        ],
      }),
    };
  }) as NonNullable<StoryObj['render']>,
  play: async ({ canvasElement }) => {
    setRange(canvasElement, 'Columns', 4);
    await expect(fact(canvasElement, 'Result')).toBe('4 by 2');
    setRange(canvasElement, 'Columns', 8);
    await expect(fact(canvasElement, 'Result')).toBe('6 by 3');
  },
};

export const Code: StoryObj = {
  name: 'Run the code',
  ...sample(`
import { pack, parseCuts, parseSize } from '@tiles-kit/core';

const cols = 8;
const [w, h] = parseSize('4x3 4:4x2', cols);

const board = pack(
  [
    { id: 'sound', w, h, cut: parseCuts('br:2x1') },
    { id: 'volume', w: 2, h: 1, slot: 'sound' },
    { id: 'light', w: 2, h: 2 },
    { id: 'door', w: 3, h: 1 },
  ],
  cols,
  { layout: 'dense' },
);

console.log(board.cols, 'x', board.rows);
for (const item of board.items) console.log(item);
console.log('Cell 3, 2:', board.at(3, 2));
`),
};
