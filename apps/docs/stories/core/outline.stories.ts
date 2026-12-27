import { offset, outline } from '@tiles-kit/core/engine';
import type { CornerStyle, OutlineSpec } from '@tiles-kit/core/engine';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { choice, range } from '../../src/argtypes.ts';
import { canvas, facts, handle, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { codeBlock, group, h, round, s, segment, slider } from '../../src/ui/index.ts';
import { fact, setRange } from '../../src/story/play.ts';
import { sample } from './sample.ts';

interface Args {
  W: number;
  H: number;
  r: number;
  cutW: number;
  cutH: number;
  gap: number;
  corner: CornerStyle;
}

type Point = readonly [number, number];

const LIMIT = {
  W: [260, 540, 1],
  H: [180, 320, 1],
  r: [0, 60, 1],
  cutW: [90, 240, 1],
  cutH: [80, 160, 1],
  gap: [0, 32, 1],
} as const;
const SIZES = 'Sizes';

const meta: Meta<Args> = {
  title: 'Core/Outline',
  id: 'core-outline',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
  args: { W: 440, H: 260, r: 30, cutW: 190, cutH: 120, gap: 14, corner: 'round' },
  argTypes: {
    W: range(SIZES, 'Tile width.', LIMIT.W, undefined, 'px'),
    H: range(SIZES, 'Tile height.', LIMIT.H, undefined, 'px'),
    cutW: range(SIZES, 'Cut width. It includes the seam.', LIMIT.cutW, undefined, 'px'),
    cutH: range(SIZES, 'Cut height. It includes the seam.', LIMIT.cutH, undefined, 'px'),
    r: range('Corners', 'Radius of the convex corners.', LIMIT.r, undefined, 'px'),
    gap: range('Corners', 'Width of the seam between the tile and its neighbor.', LIMIT.gap, undefined, 'px'),
    corner: choice('Corners', 'Corner style.', ['round', 'squircle', 'bevel'], 'round'),
  },
};

export default meta;

function trace(path: string, step: number): Point[] {
  const node = s('path', { d: path });
  const total = node.getTotalLength();
  const count = Math.max(8, Math.ceil(total / step));
  return Array.from({ length: count + 1 }, (_, i) => {
    const p = node.getPointAtLength((total * i) / count);
    return [p.x, p.y] as const;
  });
}

function nearest([x, y]: Point, line: readonly Point[]): { distance: number; at: Point } {
  let distance = Infinity;
  let at: Point = [x, y];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]!;
    const [bx, by] = line[i]!;
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const p: Point = [ax + dx * t, ay + dy * t];
    const d = Math.hypot(p[0] - x, p[1] - y);
    if (d < distance) {
      distance = d;
      at = p;
    }
  }
  return { distance, at };
}

interface Seam {
  min: number;
  max: number;
  ticks: [Point, Point][];
}

function measure(host: string, guest: string, right: number, bottom: number): Seam {
  const line = trace(host, 1.5);
  const near = trace(guest, 1.5).filter(([x, y]) => x < right && y < bottom);
  const all = near.map((p) => ({ p, ...nearest(p, line) }));
  const values = all.map((a) => a.distance);
  const every = Math.max(1, Math.floor(all.length / 9));
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    ticks: all.filter((_, i) => i % every === 0).map((a) => [a.p, a.at]),
  };
}

export const Lab: StoryObj<Args> = {
  name: 'Lab',
  render: live<Args>((args) => {
    const state = { ...args };
    const X = 34;
    const Y = 34;
    const main = canvas({
      label: 'Tile with a cut and a neighbor in the cut',
      width: 610,
      height: 388,
      caption: 'Drag the circles or move them with the arrow keys.',
    });
    const good = canvas({
      label: 'Corner with offset()',
      width: 160,
      height: 120,
      caption: 'offset(r, gap): the seam is even',
    });
    const naive = canvas({
      label: 'Corner with the same radius',
      width: 160,
      height: 120,
      caption: 'The same r on both tiles: the seam varies',
    });
    const readout = facts();
    const call = codeBlock({ label: 'Call' });
    const path = codeBlock({ label: 'Outline string', wrap: true });

    const change = (next: Partial<Args>) => {
      Object.assign(state, next);
      for (const key of ['W', 'H', 'r', 'cutW', 'cutH', 'gap'] as const) {
        const [min, max] = LIMIT[key];
        state[key] = Math.round(Math.max(min, Math.min(max, state[key])));
      }
      paint();
    };
    const field = (label: string, key: 'W' | 'H' | 'r' | 'cutW' | 'cutH' | 'gap') => {
      const [min, max, step] = LIMIT[key];
      return slider({
        label,
        value: state[key],
        min,
        max,
        step,
        unit: 'px',
        onInput: (value) => change({ [key]: value }),
      });
    };
    const fields = {
      W: field('Width (W)', 'W'),
      H: field('Height (H)', 'H'),
      r: field('Radius (r)', 'r'),
      cutW: field('Cut width', 'cutW'),
      cutH: field('Cut height', 'cutH'),
      gap: field('Seam (gap)', 'gap'),
    };
    const corner = segment<CornerStyle>({
      label: 'Corner',
      value: state.corner,
      options: ['round', 'squircle', 'bevel'],
      onChange: (value) => change({ corner: value }),
    });

    const grips = {
      W: handle(main, { label: 'Drag the width', axis: 'x', onMove: (x) => change({ W: x - X }) }),
      H: handle(main, { label: 'Drag the height', axis: 'y', onMove: (_, y) => change({ H: y - Y }) }),
      r: handle(main, { label: 'Drag the radius', axis: 'x', step: 2, onMove: (x) => change({ r: x - X }) }),
      cutW: handle(main, { label: 'Drag the cut width', axis: 'x', onMove: (x) => change({ cutW: X + state.W - x }) }),
      cutH: handle(main, {
        label: 'Drag the cut height',
        axis: 'y',
        onMove: (_, y) => change({ cutH: Y + state.H - y }),
      }),
    };
    const host = s('path', { class: 'lab-tile' });
    const guest = s('path', { class: 'lab-tile-other' });
    const ticks = s('path', { class: 'lab-line-other', 'stroke-width': 1 });
    main.draw(host, guest, ticks, ...Object.values(grips).map((g) => g.element));

    const place = (key: keyof typeof grips, x: number, y: number, text: string) => {
      const [min, max] = LIMIT[key];
      grips[key].set(x, y, { now: state[key], min, max, text });
    };

    function paint() {
      const { W, H, r, cutW, cutH, gap, corner: style } = state;
      for (const [key, item] of Object.entries(fields)) item.set(state[key as keyof typeof fields]);
      corner.set(style);
      const leg = offset(r, gap, style);
      const spec = (concave: number, seam: number): OutlineSpec => ({
        W,
        H,
        r: { tl: r, tr: r, br: r, bl: r },
        cut: { br: [cutW, cutH, concave, seam] },
        mouth: r,
        corner: style,
      });
      const at = { x: X, y: Y };
      const left = X + W - cutW + gap;
      const top = Y + H - cutH + gap;
      const own = outline({ ...spec(leg, gap), ...at });
      const flat = outline({ ...spec(r, 0), ...at });
      const inner = outline({
        W: cutW - gap,
        H: cutH - gap,
        r: { tl: r, tr: r, br: r, bl: r },
        corner: style,
        x: left,
        y: top,
      });
      const leave = Math.min(r, (cutW - gap) / 2, (cutH - gap) / 2);
      const edge = [X + W - leave - 1, Y + H - leave - 1] as const;
      const seam = measure(own, inner, ...edge);
      const other = measure(flat, inner, ...edge);
      host.setAttribute('d', own);
      guest.setAttribute('d', inner);
      const lines = (list: Seam['ticks']) =>
        list.map(([a, b]) => `M${a.map((n) => round(n)).join(' ')}L${b.map((n) => round(n)).join(' ')}`).join('');
      ticks.setAttribute('d', lines(seam.ticks));
      for (const [view, outer, data] of [
        [good, own, seam],
        [naive, flat, other],
      ] as const) {
        view.view(left - gap - 14, top - gap - 14, 132, 99);
        view.draw(
          s('path', { class: 'lab-tile', d: outer }),
          s('path', { class: 'lab-tile-other', d: inner }),
          s('path', { class: 'lab-line-other', d: lines(data.ticks), style: 'stroke-width:1' }),
        );
      }
      place('W', X + W, Y + (H - cutH) / 2, `${W} px`);
      place('H', X + (W - cutW) / 2, Y + H, `${H} px`);
      place('r', X + r, Y, `${r} px`);
      place('cutW', X + W - cutW, Y + H - cutH / 2, `${cutW} px`);
      place('cutH', X + W - cutW / 2, Y + H - cutH, `${cutH} px`);
      const span = (m: Seam) =>
        m.max - m.min < 0.06 ? `${round(m.min, 1)} px` : `${round(m.min, 1)}…${round(m.max, 1)} px`;
      readout.set({
        'Seam with offset()': span(seam),
        'Seam with the same r': span(other),
        'Concave corner': `${round(leg)} px`,
      });
      call.set(`const leg = offset(${r}, ${gap}, '${style}');

outline({
  W: ${W},
  H: ${H},
  r: { tl: ${r}, tr: ${r}, br: ${r}, bl: ${r} },
  cut: { br: [${cutW}, ${cutH}, leg, ${gap}] },
  mouth: ${r},
  corner: '${style}',
});`);
      path.set(outline(spec(leg, gap)));
    }
    paint();

    return {
      element: lab({
        label: 'Tile outline',
        controls: [
          group('Tile', fields.W.element, fields.H.element, fields.r.element, corner.element),
          group('Cut', fields.cutW.element, fields.cutH.element, fields.gap.element),
        ],
        stage: [main.element, readout.element, h('div', { class: 'lab-pair' }, good.element, naive.element)],
        output: [call.element, path.element],
      }),
      update: (changed) => change(changed),
    };
  }),
  play: async ({ canvasElement }) => {
    const code = () => canvasElement.querySelectorAll('.lab-code code')[1]!.textContent;
    const before = code();
    for (const corner of ['round', 'squircle', 'bevel']) {
      canvasElement.querySelector<HTMLInputElement>(`input[value='${corner}']`)!.click();
      for (const gap of [6, 24]) {
        setRange(canvasElement, 'Seam (gap)', gap);
        const [low, high] = fact(canvasElement, 'Seam with offset()')
          .split('…')
          .map((text) => parseFloat(text));
        await expect(Math.abs(low! - gap)).toBeLessThan(0.35);
        await expect(Math.abs((high ?? low!) - gap)).toBeLessThan(0.35);
      }
    }
    await expect(code()).not.toBe(before);
    canvasElement.querySelector<HTMLInputElement>("input[value='round']")!.click();
    setRange(canvasElement, 'Seam (gap)', 14);
    await expect(code()).toBe(before);
  },
};

export const Code: StoryObj = {
  name: 'Run the code',
  ...sample(`
import { offset, outline } from 'tiles-kit/core/engine';

const r = 24;
const gap = 12;

const path = outline({
  W: 320,
  H: 200,
  r: { tl: r, tr: r, br: r, bl: r },
  cut: { br: [140, 90, offset(r, gap), gap] },
  mouth: r,
});

console.log('Concave corner:', offset(r, gap));
console.log(path);
`),
};
