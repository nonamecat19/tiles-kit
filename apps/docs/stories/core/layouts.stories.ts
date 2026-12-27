import { CHOICES } from '@tiles-kit/core';
import type { AreaGrid, Areas, Corner, LayoutName, TileSize } from '@tiles-kit/core';
import { CORNERS, offset, outline, pack, sizeFor } from '@tiles-kit/core/engine';
import type { Item, PackOptions, Placed } from '@tiles-kit/core/engine';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { choice, flag, object, range } from '../../src/argtypes.ts';
import { canvas, facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { button, codeBlock, group, h, literal, s, segment, slider, textField, toggle } from '../../src/ui/index.ts';
import { fact, setRange } from '../../src/story/play.ts';
import { sample } from './sample.ts';

interface Args {
  layout: LayoutName;
  cols: number;
  fill: boolean;
  rows: number;
  areas: Areas;
}

interface Row {
  id: string;
  w: number;
  h: number;
  cut: Corner | '';
  cutW: number;
  cutH: number;
  slot: string;
  area: string;
}

const NAMES = CHOICES.layout;
const ABOUT: Record<LayoutName, string> = {
  dense: 'Each tile takes the first free spot from the top. A smaller tile can fill a hole before a larger one.',
  flow: 'Tiles follow the list order. The next tile never goes back, so holes remain.',
  columns: 'A tile goes where the columns are currently shortest.',
  rows: 'A row fills from left to right. The leftover width is shared among its tiles, and the row has one height.',
  areas:
    'A plan sets the places. A cell holds the id of a tile or the name from its area field. A tile that is not in the plan is not placed on the wall.',
  rail: 'The number of rows is fixed and the wall grows to the right. The columns slider has no effect here.',
};
const row = (id: string, w: number, h: number, more: Partial<Row> = {}): Row => ({
  id,
  w,
  h,
  cut: '',
  cutW: 1,
  cutH: 1,
  slot: '',
  area: '',
  ...more,
});
const START: readonly Row[] = [
  row('sound', 4, 3, { cut: 'br', cutW: 2 }),
  row('volume', 2, 1, { slot: 'sound' }),
  row('light', 2, 2),
  row('window', 2, 3),
  row('door', 3, 1),
  row('camera', 2, 2),
  row('time', 1, 1),
];
const [S, L, W, D] = ['sound', 'light', 'window', 'door'] as const;
const PLAN: Record<number, AreaGrid> = {
  4: [
    [S, S, L, L],
    [S, S, L, L],
    [W, W, D, D],
  ],
  8: [
    [S, S, S, S, L, L, W, W],
    [S, S, S, S, L, L, W, W],
    [S, S, D, D, D, D, W, W],
  ],
};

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
    areas: object('Parameters', 'Plans for `areas` by the number of columns.', 'Record<number, (string | null)[][]>'),
  },
};

export default meta;

const CELL = 72;
const GAP = 8;
const R = 14;
const at = (n: number) => n * (CELL + GAP);

function tilePath(item: Placed): string {
  const cut = Object.fromEntries(
    CORNERS.flatMap((corner) => {
      const size = item.cut[corner];
      return size ? [[corner, [at(size.w), at(size.h), offset(R, GAP), GAP] as const]] : [];
    }),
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

const toItem = ({ id, w, h: high, cut, cutW, cutH, slot, area }: Row): Item => ({
  id,
  w,
  h: high,
  ...(cut && { cut: { [cut]: { w: cutW, h: cutH } } }),
  ...(slot && { slot }),
  ...(area && { area }),
});

const FIELDS = ['w', 'h', 'cut', 'cutW', 'cutH', 'slot', 'area'] as const;
const LABELS: Record<(typeof FIELDS)[number], string> = {
  w: 'Width',
  h: 'Height',
  cut: 'Cut corner',
  cutW: 'Cut width',
  cutH: 'Cut height',
  slot: 'slot',
  area: 'area',
};

function write(row: Row, key: (typeof FIELDS)[number], text: string): void {
  if (key === 'cut') row.cut = CORNERS.find((corner) => corner === text) ?? '';
  else if (key === 'slot' || key === 'area') row[key] = text;
  else row[key] = Math.max(1, Math.floor(Number(text)) || 1);
}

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
    const listTiles = () => {
      body.replaceChildren(
        ...tiles.map((row) =>
          h(
            'tr',
            {},
            h('td', {}, row.id),
            ...FIELDS.map((key) =>
              h(
                'td',
                {},
                textField({
                  label: `${LABELS[key]} for "${row.id}"`,
                  value: String(row[key]),
                  hideLabel: true,
                  onInput: (value) => {
                    write(row, key, value.trim());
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
      rows.element.hidden = state.layout !== 'rail';
      about.textContent = ABOUT[state.layout];
      const options: PackOptions = {
        layout: state.layout,
        fill: state.fill,
        rows: state.rows,
        areas: state.areas,
      };
      const items = tiles.map(toItem);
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
      const extra: PackOptions = {
        layout: state.layout,
        ...(state.fill && state.layout !== 'rail' ? { fill: true } : {}),
        ...(state.layout === 'rail' ? { rows: state.rows } : {}),
        ...(state.layout === 'areas' ? { areas: state.areas } : {}),
      };
      call.set(
        `const items = ${literal(items, { open: true })};\n\nconst board = pack(items, ${state.cols}, ${literal(extra)});`,
      );
    }
    const add = () => {
      tiles.push(row(`new ${++added}`, 2, 1));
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
        controls: [layout.element, cols.element, rows.element, fill.element],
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
                    ...['Tile', ...FIELDS.map((key) => LABELS[key]), 'Action'].map((name) =>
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
          const holes = CORNERS.flatMap((corner) => (item.cut[corner] ? [[corner, item.cut[corner]] as const] : []));
          for (let y = 0; y < item.h; y++) {
            for (let x = 0; x < item.w; x++) {
              if (
                holes.some(
                  ([c, { w, h: high }]) =>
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
  name: 'Size for a number of columns',
  args: {},
  argTypes: {},
  parameters: { controls: { disable: true } },
  render: live(() => {
    const field = (label: string, value: number, max: number) =>
      slider({ label, value, min: 1, max, onInput: () => paint() });
    const cols = field('Columns', 8, 16);
    const w = field('Width (w)', 6, 16);
    const high = field('Height (h)', 3, 4);
    const limit = field('Limit in upTo', 4, 16);
    const smallW = field('Width up to the limit', 4, 16);
    const smallH = field('Height up to the limit', 2, 4);
    const readout = facts();
    const body = h('tbody');
    const strip = canvas({ label: 'Tile on the grid', width: 640, height: 200 });
    const call = codeBlock({ label: 'Call' });
    function paint() {
      const n = cols.get();
      const small = { w: smallW.get(), h: smallH.get() };
      const size: TileSize = { w: w.get(), h: high.get(), upTo: { [limit.get()]: small } };
      const best = sizeFor(size, n);
      const isSmall = n <= limit.get();
      body.replaceChildren(
        ...[
          ['w, h', `more than ${limit.get()} columns`, size, !isSmall] as const,
          [`upTo[${limit.get()}]`, `up to ${limit.get()} columns`, small, isSmall] as const,
        ].map(([entry, rule, own, chosen]) =>
          h(
            'tr',
            { 'data-on': chosen },
            h('td', {}, entry),
            h('td', {}, rule),
            h('td', {}, `${own.w} by ${own.h}`),
            h('td', {}, chosen ? 'Chosen' : 'Does not apply'),
          ),
        ),
      );
      const width = Math.min(best.w, n);
      const cell = Math.min(CELL, 640 / n - GAP);
      const step = cell + GAP;
      strip.view(-GAP, -GAP, Math.max(640, n * step) + GAP, best.h * step + GAP);
      strip.draw(
        ...Array.from({ length: n * best.h }, (_, i) =>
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
          d: outline({ W: width * step - GAP, H: best.h * step - GAP, r: { tl: 10, tr: 10, br: 10, bl: 10 } }),
        }),
      );
      readout.set({ Result: `${best.w} by ${best.h}`, 'On the wall': `${width} by ${best.h}` });
      call.set(`sizeFor(${literal(size)}, ${n});`);
    }
    paint();
    return {
      element: lab({
        label: 'Size for a number of columns',
        controls: [cols, w, high, limit, smallW, smallH].map(({ element }) => element),
        stage: [
          strip.element,
          readout.element,
          h(
            'div',
            { class: 'lab-scroll', tabindex: 0, role: 'region', 'aria-label': 'Which size is used' },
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
import { pack, sizeFor } from 'tiles-kit/core/engine';

const cols = 8;
const size = sizeFor({ w: 4, h: 3, upTo: { 4: { w: 4, h: 2 } } }, cols);

const board = pack(
  [
    { id: 'sound', ...size, cut: { br: { w: 2, h: 1 } } },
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
