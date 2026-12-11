import { BREAKS, columnsFor, parseBreaks } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { range, show } from '../../src/argtypes.ts';
import { canvas, codeBlock, facts, handle, lab, live, s, slider, textField } from '../../src/lab/index.ts';
import { fact, setRange, setText } from '../../src/lab/play.ts';
import { sample } from './sample.ts';

interface Args {
  width: number;
  breaks: string;
}

const text = (breaks: Readonly<Record<number, number>>) =>
  Object.entries(breaks)
    .map(([from, cols]) => `${from}:${cols}`)
    .join(' ');

const meta: Meta<Args> = {
  title: 'Core/Breakpoints',
  id: 'core-breaks',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
  args: { width: 820, breaks: text(BREAKS) },
  argTypes: {
    width: range('Parameters', 'Width of the wall, not the window.', [200, 2000, 10], undefined, 'px'),
    breaks: {
      description: 'Pairs of `width:columns`. `parseBreaks` reads the same notation.',
      control: { type: 'text' },
      table: { category: 'Parameters', type: { summary: 'string' }, defaultValue: { summary: text(BREAKS) } },
    },
  },
};

export default meta;

const MAX = 2000;
const LEFT = 20;
const SPAN = 760;
const px = (width: number) => LEFT + (width / MAX) * SPAN;

export const Lab: StoryObj<Args> = {
  name: 'Lab',
  render: live<Args>((args) => {
    const state = { ...args };
    const view = canvas({
      label: 'Width scale and wall cells',
      width: 800,
      height: 270,
      caption: 'Drag the right edge of the wall.',
    });
    const readout = facts();
    const call = codeBlock({ label: 'Call' });
    const change = (next: Partial<Args>) => {
      Object.assign(state, next);
      state.width = Math.round(Math.max(200, Math.min(MAX, state.width)) / 10) * 10;
      paint();
    };
    const width = slider({
      label: 'Wall width',
      value: state.width,
      min: 200,
      max: MAX,
      step: 10,
      unit: 'px',
      onInput: (value) => change({ width: value }),
    });
    const breaks = textField({
      label: 'Breakpoints',
      value: state.breaks,
      onInput: (value) => change({ breaks: value }),
    });
    const grip = handle(view, {
      label: 'Drag the wall width',
      axis: 'x',
      step: 10,
      onMove: (x) => change({ width: ((x - LEFT) / SPAN) * MAX }),
    });
    const content = s('g');
    view.draw(content, grip.element);

    function paint() {
      width.set(state.width);
      if (breaks.get() !== state.breaks) breaks.set(state.breaks);
      const map = parseBreaks(state.breaks);
      const cols = columnsFor(state.width, map);
      const steps = Object.keys(map)
        .map(Number)
        .sort((a, b) => a - b);
      const from = Math.max(0, ...steps.filter((n) => n <= state.width));
      const next = steps.find((n) => n > state.width);
      const cell = (px(state.width) - LEFT) / cols;
      content.replaceChildren(
        ...Array.from({ length: cols }, (_, i) =>
          s('rect', {
            class: 'lab-tile',
            x: LEFT + i * cell + 1,
            y: 20,
            width: Math.max(1, cell - 2),
            height: 90,
            rx: 4,
          }),
        ),
        s('path', { class: 'lab-axis', d: `M${LEFT} 170H${LEFT + SPAN}` }),
        s('path', {
          class: 'lab-line',
          d: `M${px(from)} 170H${px(Math.min(MAX, next ?? MAX))}`,
          style: 'stroke-width:4',
        }),
        ...steps
          .filter((n) => n <= MAX)
          .flatMap((n, i) => [
            s('path', { class: 'lab-dash', d: `M${px(n)} 150V190` }),
            s(
              'text',
              { x: px(n), y: i % 2 ? 248 : 214, 'text-anchor': n < 80 ? 'start' : 'middle' },
              `${n}: ${map[n]}`,
            ),
          ]),
      );
      grip.set(px(state.width), 65, {
        now: state.width,
        min: 200,
        max: MAX,
        text: `${state.width} px, columns: ${cols}`,
      });
      readout.set({
        Columns: cols,
        'Applies from': `${from} px`,
        'Next breakpoint': next === undefined ? 'none' : `${next} px`,
      });
      call.set(
        `columnsFor(${state.width}, ${show(map)
          .replace(/"/g, '')
          .replace(/([:,])/g, '$1 ')});`,
      );
    }
    paint();
    return {
      element: lab({
        label: 'Breakpoints',
        controls: [width.element, breaks.element],
        stage: [view.element, readout.element],
        output: [call.element],
      }),
      update: change,
    };
  }),
  play: async ({ canvasElement }) => {
    for (const [width, cols] of [
      [550, 4],
      [560, 6],
      [740, 8],
      [1000, 12],
      [1500, 16],
    ] as const) {
      setRange(canvasElement, 'Wall width', width);
      await expect(fact(canvasElement, 'Columns')).toBe(String(cols));
    }
    setText(canvasElement, 'Breakpoints', '0:2 700:5');
    await expect(fact(canvasElement, 'Columns')).toBe('5');
    setText(canvasElement, 'Breakpoints', text(BREAKS));
    setRange(canvasElement, 'Wall width', 820);
    await expect(fact(canvasElement, 'Columns')).toBe('8');
  },
};

export const Code: StoryObj = {
  name: 'Run the code',
  ...sample(`
import { BREAKS, columnsFor, parseBreaks } from '@tiles-kit/core';

console.log('default', BREAKS);
for (const width of [390, 768, 1280, 1920]) {
  console.log(width, columnsFor(width));
}

const own = parseBreaks('0:2 700:5 1200:10');
console.log('custom', own);
console.log(820, columnsFor(820, own));
`),
};
