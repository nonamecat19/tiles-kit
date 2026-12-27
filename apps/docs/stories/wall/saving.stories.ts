import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { button, h, toggle, uid } from '../../src/ui/index.ts';
import { NINE, box, wallHtml } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { domOrder, ready, settled, tileOf } from './kit/play.ts';
import { shuffle } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Saving',
  id: 'wall-saving',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const WALL = wallHtml(NINE);

export const Json: StoryObj = {
  name: 'save() and load()',
  parameters: {
    docs: codeOf(() =>
      pageCode(WALL, { cols: 6 }, 'const saved = JSON.stringify(stage.save());\nstage.load(JSON.parse(saved));'),
    ),
  },
  render: live(() => {
    const id = uid('saved');
    const input = h('textarea', { id, class: 'wk-area', spellcheck: 'false', rows: 8 });
    const error = h('p', { class: 'wk-bad', role: 'status' });
    let first = '';
    const write = () => {
      if (made.wall && document.activeElement !== input) input.value = JSON.stringify(made.wall.save(), null, 2);
    };
    const read = (text: string) => {
      try {
        const saved = JSON.parse(text);
        made.run((api) => api.load(saved));
        error.textContent = '';
      } catch (reason) {
        error.textContent = String(reason);
      }
    };
    const made = box({
      html: WALL,
      sizes: true,
      options: { cols: 6 },
      before: (el) => el.addEventListener('tk-layout', write),
      ready(api) {
        first = JSON.stringify(api.save());
        write();
        api.edit(true);
      },
    });
    return {
      element: lab({
        label: 'save() and load()',
        controls: [
          h('div', { class: 'lab-field' }, h('label', { for: id }, 'Saved state'), input),
          h(
            'div',
            { class: 'lab-row' },
            button('load(field)', () => read(input.value)),
            button('Shuffle', () => made.run(shuffle), true),
            button('Starting state', () => read(first), true),
          ),
          error,
        ],
        stage: [made.element],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    const start = api.save();
    api.load({ order: [...start.order].reverse(), sizes: { a: { w: 2, h: 2 } } });
    const text = JSON.stringify(api.save());
    api.load(start);
    await expect(domOrder(el)).toEqual(start.order);
    api.load(JSON.parse(text));
    await expect(JSON.stringify(api.save())).toBe(text);
    await expect(api.info()!.items['a']).toMatchObject({ w: 2, h: 2 });
    await expect(JSON.parse(canvasElement.querySelector('textarea')!.value)).toEqual(JSON.parse(text));
    api.load(start);
    await settled(el);
  },
};

const KEY = 'tiles-kit-docs-wall';

const STORAGE = `const KEY = '${KEY}';

try {
  stage.load(JSON.parse(localStorage.getItem(KEY)));
} catch {
  localStorage.removeItem(KEY);
}

stage.element.addEventListener('tk-save', (event) => {
  localStorage.setItem(KEY, JSON.stringify(event.detail));
});`;

export const Storage: StoryObj = {
  name: 'localStorage',
  parameters: { docs: codeOf(() => pageCode(WALL, { cols: 6 }, STORAGE)) },
  render: live(() => {
    const status = h('p', { class: 'lab-note', role: 'status' }, 'Storage is empty.');
    const show = (text: string | null) => {
      status.textContent = text ? `In storage: ${text}` : 'Storage is empty.';
    };
    const made = box({
      html: WALL,
      sizes: true,
      options: { cols: 6 },
      ready(api) {
        try {
          const text = localStorage.getItem(KEY);
          if (text) api.load(JSON.parse(text));
          show(text);
        } catch {
          localStorage.removeItem(KEY);
        }
        made.el.addEventListener('tk-save', (event) => {
          const text = JSON.stringify(event.detail);
          localStorage.setItem(KEY, text);
          show(text);
        });
      },
    });
    const editing = toggle({ label: 'Editing', value: false, onChange: (on) => made.run((api) => api.edit(on)) });
    const forget = button(
      'Clear the entry',
      () => {
        localStorage.removeItem(KEY);
        show(null);
      },
      true,
    );
    return {
      element: lab({
        label: 'localStorage',
        stage: [h('div', { class: 'lab-row' }, editing.element, forget), made.element],
        output: [status],
      }),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    const kept = localStorage.getItem(KEY);
    const start = api.save();
    localStorage.removeItem(KEY);
    api.edit(true).load({ ...start, order: [...start.order].reverse() });
    await expect(localStorage.getItem(KEY)).toBeNull();
    const before = api.save();
    tileOf(el, before.order[0]!).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(api.save()));
    await expect(api.save().order).not.toEqual(before.order);
    api.load(start).edit(false);
    if (kept === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, kept);
  },
};
