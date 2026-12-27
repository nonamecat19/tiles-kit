import type { Tiles } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { button, h } from '../../src/ui/index.ts';
import { box, tile, wallHtml } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { ready, settled, tileOf } from './kit/play.ts';
import { announcements } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Expanding a tile',
  id: 'wall-focus',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const BREAKS = { 0: 4, 560: 6 };

const open = (id: string, text: string) => `<button type="button" data-open="${id}">${text}</button>`;

const WALL = wallHtml([
  tile('news', {
    w: 3,
    h: 2,
    tone: 'a',
    label: 'News',
    content: `<div data-in>News ${open('news', 'Expand')}</div>`,
  }),
  tile('mail', {
    w: 3,
    h: 1,
    tone: 'b',
    label: 'Mail',
    content: `<div data-in>Mail ${open('map', 'Open the map')}</div>`,
  }),
  tile('map', {
    w: 3,
    h: 1,
    tone: 'c',
    label: 'Map',
    content: `<div data-in>Map ${open('map', 'Expand')}</div>`,
  }),
  tile('chat', { w: 6, h: 1, tone: 'd', label: 'Chat', content: `<div data-in>Chat ${open('chat', 'Expand')}</div>` }),
]);

const TILES: Tiles = {
  news: { size: { w: 3, h: 2, upTo: { 4: { w: 4, h: 2 } } } },
  mail: { size: { w: 3, h: 1, upTo: { 4: { w: 4, h: 1 } } } },
  map: { size: { w: 3, h: 1, upTo: { 4: { w: 4, h: 1 } } } },
};
const OPTIONS = { breaks: BREAKS, aspect: 1.1, tiles: TILES };

const MORE = `stage.element.addEventListener('click', (event) => {
  const id = event.target.closest('[data-open]')?.dataset.open;
  if (id) stage.open(stage.opened === id ? null : id);
});`;

const nameOf = (node: Element | null): string => {
  if (!node || node === document.body) return 'page';
  const id = node.closest<HTMLElement>('[data-tile]')?.dataset['tile'];
  if (!id) return 'outside the wall';
  return node.matches('[data-tile]') ? `tile ${id}` : `button in tile ${id}`;
};

export const Focus: StoryObj = {
  name: 'open(id) and Escape',
  parameters: { docs: codeOf(() => pageCode(WALL, OPTIONS, MORE)) },
  render: live(() => {
    const out = facts({ opened: 'null', 'keyboard focus': '—' });
    const paint = () =>
      out.set({ opened: made.wall?.opened ?? 'null', 'keyboard focus': nameOf(document.activeElement) });
    const later = () => requestAnimationFrame(paint);
    const made = box({
      html: WALL,
      options: OPTIONS,
      before(el) {
        for (const name of ['tk-open', 'focusin', 'focusout']) el.addEventListener(name, later);
        el.addEventListener('click', (event) => {
          const id = (event.target as Element).closest<HTMLElement>('[data-open]')?.dataset['open'];
          if (id) made.run((api) => api.open(api.opened === id ? null : id));
        });
      },
    });
    return {
      element: lab({
        label: 'Expanding a tile',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button("open('news')", () => made.run((api) => api.open('news')), true),
            button("open('chat')", () => made.run((api) => api.open('chat')), true),
            button('open(null)', () => made.run((api) => api.open(null)), true),
          ),
          made.element,
        ],
        output: [out.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, step }) => {
    const { el, api } = await ready(canvasElement);
    api.open(null);
    const from = tileOf(el, 'mail').querySelector('button')!;
    await step('The tile fills the wall and gets focus', async () => {
      from.focus();
      await userEvent.click(from);
      await expect(api.opened).toBe('map');
      await expect(document.activeElement).toBe(tileOf(el, 'map'));
      await settled(el);
      await expect(tileOf(el, 'map').getBoundingClientRect().width).toBeCloseTo(el.getBoundingClientRect().width, 0);
      await waitFor(() => expect(getComputedStyle(tileOf(el, 'news')).visibility).toBe('hidden'));
    });
    await step('Escape collapses it and focus goes back', async () => {
      await userEvent.keyboard('{Escape}');
      await expect(api.opened).toBeNull();
      await expect(document.activeElement).toBe(from);
      await settled(el);
    });
  },
};

export const Announce: StoryObj = {
  name: 'Expanding in edit mode',
  parameters: { docs: codeOf(() => "stage.edit(true);\nstage.open('news');\nstage.open(null);", 'ts') },
  render: live(() => {
    const made = box({ html: WALL, options: OPTIONS, ready: (api) => void api.edit(true) });
    const said = announcements(made.element);
    return {
      element: lab({
        label: 'Expanding in edit mode',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button("open('news')", () => made.run((api) => api.open('news')), true),
            button('open(null)', () => made.run((api) => api.open(null)), true),
          ),
          made.element,
        ],
        output: [said.element],
      }),
      destroy() {
        said.stop();
        made.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const { api } = await ready(canvasElement);
    api.edit(true).open('news');
    await waitFor(() => expect(canvasElement.querySelector('.wk-said')).toHaveTextContent('News: expanded'));
    api.open(null);
    await waitFor(() => expect(canvasElement.querySelector('.wk-said')).toHaveTextContent('News: collapsed'));
  },
};
