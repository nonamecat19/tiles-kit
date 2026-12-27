import { BREAKS, columnsFor } from '@tiles-kit/core';
import type { Breaks } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { object, range, show } from '../../src/argtypes.ts';
import { canvas, facts, handle, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { button, codeBlock, h, literal, s, slider } from '../../src/ui/index.ts';
import { fact, setRange } from '../../src/story/play.ts';
import { sample } from './sample.ts';

interface Args {
  width: number;
  breaks: Breaks;
}

const OWN: Breaks = { 0: 2, 700: 5 };

const meta: Meta<Args> = {
  title: 'Core/Breakpoints',
  id: 'core-breaks',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
  args: { width: 820, breaks: BREAKS },
  argTypes: {
    width: range('Parameters', 'Width of the wall, not the window.', [200, 2000, 10], undefined, 'px'),
    breaks: object('Parameters', 'Width and number of columns.', 'Record<number, number>', show(BREAKS)),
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
    const breaks = h(
      'div',
      { class: 'lab-row' },
      button('Default table', () => change({ breaks: BREAKS }), true),
      button('Own table', () => change({ breaks: OWN }), true),
    );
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
      const map = state.breaks;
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
      call.set(`columnsFor(${state.width}, ${literal(map)});`);
    }
    paint();
    return {
      element: lab({
        label: 'Breakpoints',
        controls: [width.element, breaks],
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
    const press = (name: string) =>
      [...canvasElement.querySelectorAll('button')].find((one) => one.textContent === name)!.click();
    press('Own table');
    await expect(fact(canvasElement, 'Columns')).toBe('5');
    press('Default table');
    setRange(canvasElement, 'Wall width', 820);
    await expect(fact(canvasElement, 'Columns')).toBe('8');
  },
};

export const Code: StoryObj = {
  name: 'Run the code',
  ...sample(`
import { BREAKS, columnsFor } from 'tiles-kit/core';

console.log('default', BREAKS);
for (const width of [390, 768, 1280, 1920]) {
  console.log(width, columnsFor(width));
}

const own = { 0: 2, 700: 5, 1200: 10 };
console.log(820, columnsFor(820, own));
`),
};
