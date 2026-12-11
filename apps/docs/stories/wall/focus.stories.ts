import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { button, facts, h, lab, live } from '../../src/lab/index.ts';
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
    size: '3x2 4:4x2',
    tone: 'a',
    label: 'News',
    content: `<div data-in>News ${open('news', 'Expand')}</div>`,
  }),
  tile('mail', {
    size: '3x1 4:4x1',
    tone: 'b',
    label: 'Mail',
    content: `<div data-in>Mail ${open('map', 'Open the map')}</div>`,
  }),
  tile('map', {
    size: '3x1 4:4x1',
    tone: 'c',
    label: 'Map',
    content: `<div data-in>Map ${open('map', 'Expand')}</div>`,
  }),
  tile('chat', { size: '6x1', tone: 'd', label: 'Chat', content: `<div data-in>Chat ${open('chat', 'Expand')}</div>` }),
]);

const MORE = `el.addEventListener('click', (event) => {
  const id = event.target.closest('[data-open]')?.dataset.open;
  if (id) stage.focus(id);
});`;

const nameOf = (node: Element | null): string => {
  if (!node || node === document.body) return 'page';
  const id = node.closest<HTMLElement>('[data-tile]')?.dataset['tile'];
  if (!id) return 'outside the wall';
  return node.matches('[data-tile]') ? `tile ${id}` : `button in tile ${id}`;
};

export const Focus: StoryObj = {
  name: 'focus(id) and Escape',
  parameters: { docs: codeOf(() => pageCode(WALL, { breaks: BREAKS, aspect: 1.1 }, MORE)) },
  render: live(() => {
    const out = facts({ focused: 'null', 'keyboard focus': '—' });
    const paint = () =>
      out.set({ focused: made.wall?.focused ?? 'null', 'keyboard focus': nameOf(document.activeElement) });
    const later = () => requestAnimationFrame(paint);
    const made = box({
      html: WALL,
      options: { breaks: BREAKS, aspect: 1.1 },
      before(el) {
        for (const name of ['tk-layout', 'focusin', 'focusout']) el.addEventListener(name, later);
        el.addEventListener('click', (event) => {
          const id = (event.target as Element).closest<HTMLElement>('[data-open]')?.dataset['open'];
          if (id) made.run((api) => api.focus(id));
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
            button("focus('news')", () => made.run((api) => api.focus('news')), true),
            button("focus('chat')", () => made.run((api) => api.focus('chat')), true),
            button('focus(null)', () => made.run((api) => api.focus(null)), true),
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
    api.focus(null);
    const from = tileOf(el, 'mail').querySelector('button')!;
    await step('The tile fills the wall and gets focus', async () => {
      from.focus();
      await userEvent.click(from);
      await expect(api.focused).toBe('map');
      await expect(document.activeElement).toBe(tileOf(el, 'map'));
      await settled(el);
      await expect(tileOf(el, 'map').getBoundingClientRect().width).toBeCloseTo(el.getBoundingClientRect().width, 0);
      await waitFor(() => expect(getComputedStyle(tileOf(el, 'news')).visibility).toBe('hidden'));
    });
    await step('Escape collapses it and focus goes back', async () => {
      await userEvent.keyboard('{Escape}');
      await expect(api.focused).toBeNull();
      await expect(document.activeElement).toBe(from);
      await settled(el);
    });
  },
};

export const Announce: StoryObj = {
  name: 'Expanding in edit mode',
  parameters: { docs: codeOf(() => "stage.edit(true);\nstage.focus('news');\nstage.focus(null);", 'ts') },
  render: live(() => {
    const made = box({ html: WALL, options: { breaks: BREAKS, aspect: 1.1 }, ready: (api) => void api.edit(true) });
    const said = announcements(made.element);
    return {
      element: lab({
        label: 'Expanding in edit mode',
        stage: [
          h(
            'div',
            { class: 'lab-row' },
            button("focus('news')", () => made.run((api) => api.focus('news')), true),
            button('focus(null)', () => made.run((api) => api.focus(null)), true),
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
    api.edit(true).focus('news');
    await waitFor(() => expect(canvasElement.querySelector('.wk-said')).toHaveTextContent('News: expanded'));
    api.focus(null);
    await waitFor(() => expect(canvasElement.querySelector('.wk-said')).toHaveTextContent('News: collapsed'));
  },
};
