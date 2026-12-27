import { DEFAULTS } from '@tiles-kit/core';
import { advance, lead, spring } from '@tiles-kit/core/engine';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { LIMITS, range } from '../../src/argtypes.ts';
import { canvas, facts, lab } from '../../src/lab/index.ts';
import { live, loop } from '../../src/story/index.ts';
import { button, codeBlock, h, round, s, slider } from '../../src/ui/index.ts';
import { fact, setRange } from '../../src/story/play.ts';
import { sample } from './sample.ts';

interface Args {
  stiff: number;
  damp: number;
  stretch: number;
  distance: number;
}

const DISTANCE = [-440, 440, 10] as const;

const meta: Meta<Args> = {
  title: 'Core/Springs',
  id: 'core-springs',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
  args: { stiff: DEFAULTS.stiff, damp: DEFAULTS.damp, stretch: DEFAULTS.stretch, distance: 440 },
  argTypes: {
    stiff: range('Parameters', 'Stiffness. A larger number gives faster motion.', LIMITS.stiff, DEFAULTS.stiff),
    damp: range('Parameters', 'Damping. Below 1 it oscillates around the target.', LIMITS.damp, DEFAULTS.damp),
    stretch: range(
      'Parameters',
      'Stretch: how much faster the leading edge is than the trailing one.',
      LIMITS.stretch,
      DEFAULTS.stretch,
    ),
    distance: range(
      'Parameters',
      'Distance the tile travels. A negative number means moving left.',
      DISTANCE,
      undefined,
      'px',
    ),
  },
};

export default meta;

const TILE = 120;
const STEP = 1 / 120;
const LIMIT = 6;

interface Run {
  left: number[];
  right: number[];
  settle: number;
  over: number;
  widest: number;
}

function simulate({ stiff, damp, stretch, distance }: Args): Run {
  const from = distance < 0 ? -distance : 0;
  const a = spring(from);
  const b = spring(from + TILE);
  a.to = from + distance;
  b.to = a.to + TILE;
  lead(a, b, stretch);
  const run: Run = { left: [a.x], right: [b.x], settle: 0, over: 0, widest: TILE };
  const way = Math.sign(distance);
  for (let t = STEP; t < LIMIT; t += STEP) {
    const first = advance(a, STEP, stiff, damp);
    const second = advance(b, STEP, stiff, damp);
    run.left.push(a.x);
    run.right.push(b.x);
    run.over = Math.max(run.over, (a.x - a.to) * way, (b.x - b.to) * way);
    run.widest = Math.max(run.widest, b.x - a.x);
    run.settle = t;
    if (!first && !second) break;
  }
  return run;
}

export const Lab: StoryObj<Args> = {
  name: 'Lab',
  render: live<Args>((args) => {
    const state = { ...args };
    let run = simulate(state);
    let time = 0;
    const track = canvas({
      label: 'Tile moving to its target',
      width: 640,
      height: 130,
      caption: 'The dashed line shows the target.',
    });
    const plot = canvas({
      label: 'Position of the left and right edges over time',
      width: 640,
      height: 280,
      caption: 'Green line: left edge. Orange line: right edge. Time runs horizontally.',
    });
    const readout = facts();
    const call = codeBlock({ label: 'Call' });
    const tile = s('rect', { class: 'lab-tile', y: 25, height: 80, rx: 16 });
    const goal = s('rect', { class: 'lab-dash', y: 25, height: 80, width: TILE, rx: 16 });
    const chart = s('g');
    const cursor = s('path', { class: 'lab-dash' });
    track.draw(tile, goal);
    plot.draw(chart, cursor);
    const x0 = 40;
    const left = (value: number) => x0 + value;
    const span = () => Math.max(0.5, Math.ceil(run.settle * 4) / 4);
    const tx = (t: number) => 44 + (t / span()) * 580;
    const ty = (value: number) => 240 - ((value + 60) / (440 + TILE + 120)) * 220;

    const show = () => {
      const i = Math.min(run.left.length - 1, Math.round(time / STEP));
      tile.setAttribute('x', String(left(run.left[i]!)));
      tile.setAttribute('width', String(Math.max(1, run.right[i]! - run.left[i]!)));
      cursor.setAttribute('d', `M${tx(Math.min(time, run.settle))} 20V240`);
    };
    const motion = loop((dt) => {
      time += dt;
      show();
      return time < run.settle;
    });
    const play = () => {
      time = 0;
      motion.stop();
      motion.start();
    };
    const change = (next: Partial<Args>) => {
      Object.assign(state, next);
      paint();
    };
    const fields = {
      stiff: slider({
        label: 'Stiffness (stiff)',
        value: state.stiff,
        min: LIMITS.stiff[0],
        max: LIMITS.stiff[1],
        step: LIMITS.stiff[2],
        onInput: (value) => change({ stiff: value }),
      }),
      damp: slider({
        label: 'Damping (damp)',
        value: state.damp,
        min: LIMITS.damp[0],
        max: LIMITS.damp[1],
        step: LIMITS.damp[2],
        onInput: (value) => change({ damp: value }),
      }),
      stretch: slider({
        label: 'Stretch (stretch)',
        value: state.stretch,
        min: LIMITS.stretch[0],
        max: LIMITS.stretch[1],
        step: LIMITS.stretch[2],
        onInput: (value) => change({ stretch: value }),
      }),
      distance: slider({
        label: 'Distance',
        value: state.distance,
        min: DISTANCE[0],
        max: DISTANCE[1],
        step: DISTANCE[2],
        unit: 'px',
        onInput: (value) => change({ distance: value }),
      }),
    };

    function paint() {
      for (const [key, item] of Object.entries(fields)) item.set(state[key as keyof Args]);
      motion.stop();
      run = simulate(state);
      time = run.settle;
      goal.setAttribute('x', String(left(Math.max(0, state.distance))));
      const line = (values: number[]) =>
        values.map((v, i) => `${i ? 'L' : 'M'}${round(tx(i * STEP))} ${round(ty(v))}`).join('');
      const end = run.left.length - 1;
      const marks = Array.from({ length: 5 }, (_, i) => (span() * i) / 4);
      chart.replaceChildren(
        ...marks.flatMap((t, i) => [
          s('path', { class: 'lab-axis', d: `M${tx(t)} 20V240` }),
          s(
            'text',
            { x: tx(t), y: 266, 'text-anchor': i === 0 ? 'start' : i === 4 ? 'end' : 'middle' },
            `${round(t, 2)} s`,
          ),
        ]),
        s('path', { class: 'lab-dash', d: `M44 ${ty(run.left[end]!)}H624M44 ${ty(run.right[end]!)}H624` }),
        s('path', { class: 'lab-line', d: line(run.left) }),
        s('path', { class: 'lab-line-other', d: line(run.right) }),
      );
      readout.set({
        'Time to settle': run.settle >= LIMIT - STEP * 2 ? `over ${LIMIT} s` : `${round(run.settle)} s`,
        Overshoot: `${round(run.over, 1)} px`,
        'Largest width': `${round(run.widest, 1)} px`,
      });
      const from = Math.max(0, -state.distance);
      call.set(`const left = spring(${from});
const right = spring(${from + TILE});
left.to = ${from + state.distance};
right.to = ${from + state.distance + TILE};
lead(left, right, ${state.stretch});

let moving = true;
while (moving) {
  const a = advance(left, 1 / 120, ${state.stiff}, ${state.damp});
  const b = advance(right, 1 / 120, ${state.stiff}, ${state.damp});
  moving = a || b;
}`);
      show();
    }
    paint();
    return {
      element: lab({
        label: 'Springs',
        controls: [
          ...Object.values(fields).map((f) => f.element),
          h('div', { class: 'lab-row' }, button('Run the motion', play)),
        ],
        stage: [track.element, plot.element, readout.element],
        output: [call.element],
      }),
      update: change,
      destroy: motion.stop,
    };
  }),
  play: async ({ canvasElement }) => {
    const number = (name: string) => parseFloat(fact(canvasElement, name));
    setRange(canvasElement, 'Damping (damp)', 0.3);
    const bouncy = number('Overshoot');
    setRange(canvasElement, 'Damping (damp)', 1);
    await expect(number('Overshoot')).toBeLessThan(bouncy);
    await expect(number('Overshoot')).toBeLessThan(1);
    setRange(canvasElement, 'Damping (damp)', DEFAULTS.damp);
    setRange(canvasElement, 'Stretch (stretch)', 0);
    await expect(number('Largest width')).toBe(TILE);
    setRange(canvasElement, 'Stretch (stretch)', DEFAULTS.stretch);
    await expect(number('Largest width')).toBeGreaterThan(TILE);
  },
};

export const Code: StoryObj = {
  name: 'Run the code',
  ...sample(`
import { advance, spring } from 'tiles-kit/core/engine';

const s = spring(0);
s.to = 100;

let time = 0;
while (advance(s, 1 / 60, 180, 0.82)) {
  time += 1 / 60;
  if (Math.round(time * 60) % 6 === 0) console.log(time, s.x);
}
console.log('Settled:', time, s.x);
`),
};
