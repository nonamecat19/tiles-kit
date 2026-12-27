import type { Joint, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { pickArgTypes } from '../../src/argtypes.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { h } from '../../src/ui/index.ts';
import { box, tile, wallHtml } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { ready } from './kit/play.ts';
import { figure } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Corners and seams',
  id: 'wall-corners',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const WALL = wallHtml([
  tile('a', { w: 3, h: 3, cut: 'br', tone: 'a' }),
  tile('b', { w: 1, h: 1, slot: 'a', tone: 'b' }),
  tile('c', { w: 1, h: 2, tone: 'c' }),
  tile('d', { w: 1, h: 1, tone: 'd' }),
  tile('e', { w: 4, h: 1, tone: 'c' }),
]);

type Args = Pick<WallOptions, 'corner' | 'r' | 'gap' | 'joint' | 'ring'>;

export const Corners: StoryObj<Args> = {
  name: 'Radius, seam and rim',
  args: { corner: 'squircle', r: 34, gap: 12, joint: 'equal', ring: 1.5 },
  argTypes: pickArgTypes('corner', 'r', 'gap', 'joint', 'ring'),
  parameters: { docs: codeOf<Args>((args) => pageCode(WALL, { cols: 4, ...args })) },
  render: live<Args>((args) => {
    const out = facts();
    const paint = () => {
      const info = made.wall?.info();
      if (info)
        out.set({
          'info().r': info.r.toFixed(1),
          'info().joint': info.joint.toFixed(1),
          'info().concave': info.concave.toFixed(1),
          'info().gap': info.gap,
        });
    };
    const made = box({
      html: WALL,
      options: { cols: 4, ...args },
      before: (el) => el.addEventListener('tk-layout', paint),
      ready: paint,
    });
    made.element.style.setProperty('--tk-rim', 'currentColor');
    return {
      element: lab({
        label: 'Radius, seam and rim',
        stage: [h('div', { style: 'max-width:560px' }, made.element)],
        output: [out.element],
      }),
      update: made.set,
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, args }) => {
    const { api } = await ready(canvasElement);
    await waitFor(() => expect(api.info()!.gap).toBe(args.gap));
    api.set({ r: 9999 });
    await expect(api.info()!.r).toBeCloseTo(Math.min(api.info()!.cell, api.info()!.cellHeight) / 2, 5);
    api.set({ r: args.r, joint: 'gap' });
    await expect(api.info()!.joint).toBe(Math.min(args.r!, args.gap!));
    api.set({ joint: args.joint });
  },
};

type Shared = Pick<WallOptions, 'r' | 'gap'>;

const compare = (label: string, sets: readonly (readonly [string, WallOptions])[]) =>
  live<Shared>((args) => {
    const all = sets.map(([caption, options]) => ({
      caption,
      made: box({ html: WALL, options: { cols: 4, ...args, ...options } }),
    }));
    return {
      element: lab({
        label,
        stage: [h('div', { class: 'wk-grid' }, ...all.map(({ caption, made }) => figure(caption, made.element)))],
      }),
      update: (changed) => all.forEach(({ made }) => made.set(changed)),
      destroy: () => all.forEach(({ made }) => made.destroy()),
    };
  });

export const Styles: StoryObj<Shared> = {
  name: 'Three corner styles',
  args: { r: 40, gap: 12 },
  argTypes: pickArgTypes('r', 'gap'),
  parameters: {
    docs: codeOf<Shared>((args) =>
      (['round', 'squircle', 'bevel'] as const)
        .map((corner) => `<div data-wall data-corner="${corner}" data-r="${args.r}" data-gap="${args.gap}">…</div>`)
        .join('\n'),
    ),
  },
  render: compare(
    'Three corner styles',
    (['round', 'squircle', 'bevel'] as const).map((corner) => [`\`corner: '${corner}'\``, { corner }] as const),
  ),
};

const JOINTS: readonly Joint[] = ['equal', 'gap', 0];

export const Joints: StoryObj<Shared> = {
  name: 'Corners next to a seam',
  args: { r: 34, gap: 10 },
  argTypes: pickArgTypes('r', 'gap'),
  parameters: {
    docs: codeOf<Shared>((args) =>
      JOINTS.map(
        (joint) => `<div data-wall data-joint="${joint}" data-r="${args.r}" data-gap="${args.gap}">…</div>`,
      ).join('\n'),
    ),
  },
  render: compare(
    'Corners next to a seam',
    JOINTS.map((joint) => [`\`joint: ${typeof joint === 'number' ? joint : `'${joint}'`}\``, { joint }] as const),
  ),
};
