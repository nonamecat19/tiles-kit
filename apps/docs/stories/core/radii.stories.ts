import { jointRadius, offset, outline, seatRadius } from '@tiles-kit/core/engine';
import type { CornerStyle, Joint, Seat } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { choice, range } from '../../src/argtypes.ts';
import { canvas, facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { codeBlock, group, h, round, s, segment, slider } from '../../src/ui/index.ts';
import { fact, setRange } from '../../src/story/play.ts';
import { sample } from './sample.ts';

interface Args {
  R: number;
  gap: number;
  joint: 'equal' | 'gap' | 'number';
  size: number;
  inset: number;
  seat: Seat;
  padding: number;
  corner: CornerStyle;
}

const meta: Meta<Args> = {
  title: 'Core/Radii',
  id: 'core-radii',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
  args: { R: 40, gap: 12, joint: 'gap', size: 8, inset: 12, seat: 'concentric', padding: 22, corner: 'round' },
  argTypes: {
    R: range('Shared', 'Radius of the outer corner.', [0, 60, 1], undefined, 'px'),
    corner: choice('Shared', 'Corner style.', ['round', 'squircle', 'bevel'], 'round'),
    gap: range('Joint', 'Seam width.', [0, 32, 1], undefined, 'px'),
    joint: choice('Joint', 'Rule for the corners that touch a neighbor.', ['equal', 'gap', 'number']),
    size: range('Joint', 'Joint radius when `joint` is a number.', [0, 60, 1], undefined, 'px'),
    inset: range('Guest tile', 'Distance from the edge of the host.', [0, 40, 1], undefined, 'px'),
    seat: choice('Guest tile', 'Rule for the guest radius.', ['concentric', 'round']),
    padding: range('Content', 'Inner padding of the tile.', [0, 60, 1], undefined, 'px'),
  },
};

export default meta;

const all = (r: number) => ({ tl: r, tr: r, br: r, bl: r });

export const Lab: StoryObj<Args> = {
  name: 'Lab',
  render: live<Args>((args) => {
    const state = { ...args };
    const joints = canvas({
      label: 'Two neighboring tiles',
      width: 300,
      height: 180,
      caption: 'Joint: corners at the seam have their own radius',
    });
    const seats = canvas({ label: 'Tile on a tile', width: 300, height: 180, caption: 'Guest tile with an inset' });
    const inner = canvas({ label: 'Content inside a tile', width: 300, height: 180, caption: 'Content with padding' });
    const readout = facts();
    const call = codeBlock({ label: 'Calls' });
    const change = (next: Partial<Args>) => {
      Object.assign(state, next);
      paint();
    };
    const field = (label: string, key: 'R' | 'gap' | 'size' | 'inset' | 'padding', max: number) =>
      slider({ label, value: state[key], min: 0, max, unit: 'px', onInput: (value) => change({ [key]: value }) });
    const fields = {
      R: field('Radius (R)', 'R', 60),
      gap: field('Seam (gap)', 'gap', 32),
      size: field('Number for joint', 'size', 60),
      inset: field('Inset', 'inset', 40),
      padding: field('Padding', 'padding', 60),
    };
    const corner = segment<CornerStyle>({
      label: 'Corner',
      value: state.corner,
      options: ['round', 'squircle', 'bevel'],
      onChange: (value) => change({ corner: value }),
    });
    const joint = segment<Args['joint']>({
      label: 'joint',
      value: state.joint,
      options: ['equal', 'gap', { value: 'number', label: 'number' }],
      onChange: (value) => change({ joint: value }),
    });
    const seat = segment<Seat>({
      label: 'seat',
      value: state.seat,
      options: ['concentric', 'round'],
      onChange: (value) => change({ seat: value }),
    });

    function paint() {
      for (const [key, item] of Object.entries(fields)) item.set(state[key as keyof typeof fields]);
      corner.set(state.corner);
      joint.set(state.joint);
      seat.set(state.seat);
      const { R, gap, inset, padding } = state;
      const rule: Joint = state.joint === 'number' ? state.size : state.joint;
      const J = jointRadius(R, gap, rule);
      const w = (260 - gap) / 2;
      const shape = (x: number, y: number, W: number, H: number, r: ReturnType<typeof all>, name: string) =>
        s('path', { class: name, d: outline({ W, H, r, x, y, corner: state.corner }) });
      joints.draw(
        shape(20, 20, w, 140, { tl: R, tr: J, br: J, bl: R }, 'lab-tile'),
        shape(20 + w + gap, 20, w, 140, { tl: J, tr: R, br: R, bl: J }, 'lab-tile-other'),
      );
      const W = 130;
      const H = 64;
      const S = seatRadius(R, inset, state.seat, W, H);
      seats.draw(
        shape(20, 20, 260, 140, all(R), 'lab-tile'),
        shape(280 - inset - W, 160 - inset - H, W, H, all(S), 'lab-tile-other'),
      );
      const P = Math.max(0, R - padding);
      inner.draw(
        shape(20, 20, 260, 140, all(R), 'lab-tile'),
        shape(20 + padding, 20 + padding, 260 - padding * 2, 140 - padding * 2, all(P), 'lab-tile-other'),
      );
      readout.set({
        'Joint radius': `${round(J)} px`,
        'Concave corner': `${round(offset(J, gap, state.corner))} px`,
        'Guest radius': `${round(S)} px`,
        'Content radius': `${round(P)} px`,
      });
      call.set(`const joint = jointRadius(${R}, ${gap}, ${typeof rule === 'number' ? rule : `'${rule}'`});
const guest = seatRadius(${R}, ${inset}, '${state.seat}', ${W}, ${H});
const inner = Math.max(0, ${R} - ${padding});`);
    }
    paint();
    return {
      element: lab({
        label: 'Radii',
        controls: [
          group('Shared', fields.R.element, corner.element),
          group('Joint', joint.element, fields.gap.element, fields.size.element),
          group('Guest tile', seat.element, fields.inset.element),
          group('Content', fields.padding.element),
        ],
        stage: [h('div', { class: 'lab-trio' }, joints.element, seats.element, inner.element)],
        output: [readout.element, call.element],
      }),
      update: change,
    };
  }),
  play: async ({ canvasElement }) => {
    setRange(canvasElement, 'Padding', 50);
    await expect(fact(canvasElement, 'Content radius')).toBe('0 px');
    setRange(canvasElement, 'Padding', 22);
    await expect(fact(canvasElement, 'Content radius')).toBe('18 px');
    await expect(fact(canvasElement, 'Joint radius')).toBe('12 px');
    await expect(fact(canvasElement, 'Guest radius')).toBe('28 px');
  },
};

export const Code: StoryObj = {
  name: 'Run the code',
  ...sample(`
import { jointRadius, seatRadius } from 'tiles-kit/core/engine';

console.log('equal', jointRadius(40, 12, 'equal'));
console.log('gap', jointRadius(40, 12, 'gap'));
console.log('number', jointRadius(40, 12, 8));

console.log('concentric', seatRadius(40, 12, 'concentric', 130, 64));
console.log('round', seatRadius(40, 12, 'round', 130, 64));

const inner = (R, padding) => Math.max(0, R - padding);
console.log('content', inner(40, 22), inner(40, 60));
`),
};
