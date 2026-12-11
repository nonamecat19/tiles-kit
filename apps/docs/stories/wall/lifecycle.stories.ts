import { wall } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { button, codeBlock, facts, h, lab, live, slider } from '../../src/lab/index.ts';
import { NINE, box, tile, wallHtml } from './kit/box.ts';
import { codeOf } from './kit/code.ts';
import { ready, settled } from './kit/play.ts';
import { turn } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Lifecycle',
  id: 'wall-lifecycle',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const SMALL = wallHtml([
  tile('a', { size: '2x2', cut: 'br:1x1', tone: 'a' }),
  tile('b', { size: '1x1', slot: 'a', tone: 'b' }),
  tile('c', { size: '2x1', tone: 'c' }),
  tile('d', { size: '1x1', tone: 'd' }),
  tile('e', { size: '1x1', tone: 'b' }),
]);

const clip = (text: string) =>
  text
    .replace(/path\(((?:evenodd, ?)?)("|&quot;)[^)]*\2\)/g, 'path($1$2…$2)')
    .replace(/ style="[^"]*"/g, (all) => (all.length > 90 ? all.replace(/; /g, ';\n    ') : all));

export const Destroy: StoryObj = {
  name: 'wall() and destroy()',
  parameters: { docs: codeOf(() => 'const stage = wall(el);\nstage.destroy();', 'ts') },
  render: live(() => {
    const code = codeBlock({ label: 'Markup now', wrap: true });
    const out = facts({ wall: 'exists' });
    const paint = () => {
      const copy = made.el.cloneNode(true) as HTMLElement;
      for (const extra of [...copy.children].slice(2)) extra.remove();
      code.set(clip(copy.outerHTML));
    };
    const made = box({
      html: SMALL,
      options: { cols: 6 },
      before: (el) => el.addEventListener('tk-rest', paint),
      ready: paint,
    });
    const run = (action: () => void, state: string) => () => {
      action();
      out.set({ wall: state });
      paint();
    };
    return {
      element: lab({
        label: 'wall() and destroy()',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button(
              'wall(el)',
              run(() => void made.create(), 'exists'),
            ),
            button(
              'destroy()',
              run(() => wall(made.el).destroy(), 'none'),
              true,
            ),
            button(
              'edit()',
              run(() => wall(made.el).edit(), 'exists'),
              true,
            ),
          ),
          made.element,
        ],
        output: [out.element, code.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, step }) => {
    const { el, api } = await ready(canvasElement);
    await step('A second call returns the same wall', async () => {
      await expect(wall(el, { gap: 4 })).toBe(api);
      await expect(api.info()!.gap).toBe(4);
      api.set({ gap: undefined });
    });
    await step('destroy() returns the markup to its original state', async () => {
      api.edit(true).focus('c');
      api.destroy();
      const fresh = document.createElement('div');
      fresh.innerHTML = SMALL;
      await expect(el.outerHTML).toBe(fresh.innerHTML);
      await expect(el.parentElement!.children).toHaveLength(1);
    });
    wall(el, { cols: 6 });
    await waitFor(() => expect(el).toHaveAttribute('data-ready'));
  },
};

export const Refresh: StoryObj = {
  name: 'refresh() after a variable changes',
  parameters: { docs: codeOf(() => "el.style.setProperty('--tk-gap', '24px');\nstage.refresh();", 'ts') },
  render: live(() => {
    const out = facts({ '--tk-gap': '12px', 'info().gap': 12 });
    const paint = () =>
      out.set({
        '--tk-gap': getComputedStyle(made.el).getPropertyValue('--tk-gap'),
        'info().gap': made.wall?.info()?.gap ?? '—',
      });
    const made = box({
      html: wallHtml(NINE),
      options: { cols: 6 },
      before: (el) => el.addEventListener('tk-layout', paint),
    });
    const gap = slider({
      label: '--tk-gap in style',
      value: 12,
      min: 0,
      max: 40,
      unit: 'px',
      onInput(value) {
        made.el.style.setProperty('--tk-gap', `${value}px`);
        paint();
      },
    });
    return {
      element: lab({
        label: 'refresh()',
        controls: [gap.element, button('refresh()', () => made.run((api) => api.refresh()))],
        stage: [made.element],
        output: [out.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    const before = api.info()!.gap;
    el.style.setProperty('--tk-gap', '30px');
    await expect(api.info()!.gap).toBe(before);
    api.refresh();
    await expect(api.info()!.gap).toBe(30);
    el.style.removeProperty('--tk-gap');
    api.refresh();
    await settled(el);
  },
};

let added = 0;

export const Tiles: StoryObj = {
  name: 'Tiles come and go',
  parameters: {
    docs: codeOf(
      () =>
        'el.insertAdjacentHTML(\'beforeend\', \'<div data-tile="new" data-size="2x1" data-tone="b"><div data-in>new</div></div>\');\nel.querySelector(\'[data-tile="new"]\').remove();',
      'ts',
    ),
  },
  render: live(() => {
    const out = facts();
    const made = box({
      html: SMALL,
      sizes: true,
      options: { cols: 6 },
      before: (el) =>
        el.addEventListener('tk-layout', (event) =>
          out.set({ order: (event as CustomEvent<{ order: string[] }>).detail.order.join(', ') }),
        ),
    });
    const add = () =>
      made.el.insertAdjacentHTML(
        'beforeend',
        tile(`n${++added}`, { size: `${1 + (added % 3)}x1`, tone: (['a', 'b', 'c', 'd'] as const)[added % 4]! }),
      );
    const remove = () => made.el.querySelector(':scope > [data-tile]:last-of-type')?.remove();
    return {
      element: lab({
        label: 'Tiles come and go',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button('Add', add),
            button('Remove the last one', remove, true),
            button('Move', () => made.run((api) => turn(api, 1)), true),
          ),
          made.element,
        ],
        output: [out.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    el.insertAdjacentHTML('beforeend', tile('x', { size: '3x1', tone: 'b' }));
    await waitFor(() => expect(api.info()!.items['x']?.w).toBe(3));
    el.querySelector('[data-tile="x"]')!.remove();
    await waitFor(() => expect(api.info()!.items['x']).toBeUndefined());
  },
};
