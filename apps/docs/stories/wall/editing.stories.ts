import { wall } from '@tiles-kit/core';
import type { Labels } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { toggle } from '../../src/ui/index.ts';
import { box, tile, wallHtml } from './kit/box.ts';
import { codeOf, pageCode } from './kit/code.ts';
import { CUSTOM_LABELS } from './kit/labels.ts';
import { eventLog } from './kit/log.ts';
import { domOrder, drag, ready, settled, tileOf } from './kit/play.ts';
import { announcements } from './kit/tools.ts';

const meta: Meta = {
  title: 'Wall/Editing',
  id: 'wall-editing',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

const BREAKS = { 0: 4, 560: 6 };

const WALL = wallHtml([
  tile('clock', { w: 3, h: 2, cut: 'br', tone: 'a', label: 'Clock', content: '<div data-in>14:05</div>' }),
  tile('alarm', {
    w: 1,
    h: 1,
    slot: 'clock',
    tone: 'b',
    label: 'Alarm',
    content: '<button data-in type="button" data-count>+1</button>',
  }),
  tile('mail', {
    w: 2,
    h: 1,
    tone: 'c',
    label: 'Mail',
    content: '<button data-in type="button" data-count>7 messages</button>',
  }),
  tile('music', {
    w: 2,
    h: 1,
    tone: 'd',
    label: 'Music',
    content: '<div data-in data-free><button type="button" data-count>Pause</button></div>',
  }),
  tile('map', { w: 2, h: 1, tone: 'c', label: 'Map', content: '<div data-in>Map</div>' }),
  tile('notes', { w: 1, h: 1, tone: 'a', label: 'Notes', content: '<div data-in>3</div>' }),
]);

interface EditArgs {
  wording: 'custom' | 'built-in';
}

const labelsOf = (wording: EditArgs['wording']): Labels | undefined =>
  wording === 'custom' ? CUSTOM_LABELS : undefined;

const MORE = 'stage.edit(true);';

export const Edit: StoryObj<EditArgs> = {
  name: 'Mouse, touch and keyboard',
  args: { wording: 'custom' },
  argTypes: {
    wording: choice(
      'Language',
      '`custom` passes its own `labels`, `built-in` keeps the default ones.',
      ['custom', 'built-in'],
      'custom',
    ),
  },
  parameters: {
    docs: codeOf<EditArgs>(({ wording }) =>
      pageCode(WALL, wording === 'custom' ? { breaks: BREAKS, labels: 'LABELS' } : { breaks: BREAKS }, MORE).replace(
        "'LABELS'",
        'custom',
      ),
    ),
  },
  render: live<EditArgs>((args) => {
    const log = eventLog(['tk-order', 'tk-save', 'tk-layout']);
    const out = facts({ 'button clicks': 0 });
    let clicks = 0;
    const made = box({
      html: WALL,
      options: { breaks: BREAKS, labels: labelsOf(args.wording) },
      before: log.watch,
      ready: (api) => void api.edit(true),
    });
    made.el.addEventListener('click', (event) => {
      if ((event.target as Element).closest('[data-count]')) out.set({ 'button clicks': ++clicks });
    });
    const said = announcements(made.element);
    const editing = toggle({ label: 'Edit mode', value: true, onChange: (on) => made.run((api) => api.edit(on)) });
    return {
      element: lab({
        label: 'Editing',
        stage: [editing.element, made.element],
        output: [said.element, out.element, log.element],
      }),
      update: ({ wording }) => {
        if (wording) made.set({ labels: labelsOf(wording) });
      },
      destroy() {
        said.stop();
        made.destroy();
      },
    };
  }),
  play: async ({ canvasElement, args, step }) => {
    const { el, api } = await ready(canvasElement);
    const start = api.save();
    const said = canvasElement.querySelector('.wk-said')!;
    api.edit(true);
    await step('An arrow key moves the tile and focus stays on it', async () => {
      tileOf(el, 'mail').focus();
      await userEvent.keyboard('{ArrowRight}');
      await expect(domOrder(el).indexOf('mail')).toBeGreaterThan(start.order.indexOf('mail'));
      await expect(document.activeElement).toBe(tileOf(el, 'mail'));
      if (args.wording === 'custom') await waitFor(() => expect(said).toHaveTextContent('Mail is now card 4 of 6'));
    });
    await step('Shift with an arrow key resizes', async () => {
      await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
      await expect(api.info()!.items['mail']).toMatchObject({ w: 2, h: 2 });
      if (args.wording === 'custom')
        await waitFor(() => expect(said).toHaveTextContent('Mail is now 2 wide and 2 high'));
    });
    await settled(el);
    await step('Dragging with a pointer', async () => {
      const before = domOrder(el);
      const to = tileOf(el, 'notes').getBoundingClientRect();
      await drag(el, tileOf(el, 'clock'), to.left + to.width / 2, to.top + to.height / 2);
      await settled(el);
      await expect(domOrder(el)).not.toEqual(before);
      await expect(domOrder(el)).toEqual(api.info()!.order);
      await expect(el.hasAttribute('data-drag')).toBe(false);
    });
    await step('A button works only inside data-free', async () => {
      const read = () => canvasElement.querySelectorAll('.lab-facts dd')[0]!.textContent;
      const before = Number(read());
      tileOf(el, 'mail').querySelector('button')!.click();
      await expect(Number(read())).toBe(before);
      tileOf(el, 'music').querySelector('button')!.click();
      await expect(Number(read())).toBe(before + 1);
    });
    api.load(start);
    await settled(el);
  },
};

const FIVE = wallHtml(
  ['a', 'b', 'c', 'd', 'e'].map((id, i) =>
    tile(id, { w: 2, h: 1, tone: (['a', 'b', 'c', 'd', 'c'] as const)[i]!, label: `Tile ${id.toUpperCase()}` }),
  ),
);

const FRAMEWORK = `stage.element.addEventListener('tk-order', (event) => {
  event.preventDefault();
  setOrder(event.detail.order);
});
stage.edit(true);`;

interface FrameworkArgs {
  delay: number;
}

export const Framework: StoryObj<FrameworkArgs> = {
  name: 'A framework owns the order',
  args: { delay: 300 },
  argTypes: {
    delay: {
      description: 'Delay before the nodes are reordered. The wall shows the new order at once.',
      control: { type: 'range', min: 0, max: 1500, step: 100 },
      table: { category: 'Example', type: { summary: 'number', detail: 'ms' } },
    },
  },
  parameters: { docs: codeOf(() => pageCode(FIVE, { breaks: BREAKS }, FRAMEWORK)) },
  render: live<FrameworkArgs>((args) => {
    const out = facts({ 'wall order': 'a, b, c, d, e', 'DOM order': 'a, b, c, d, e' });
    let delay = args.delay;
    let timer = 0;
    const paint = () =>
      out.set({ 'wall order': made.wall?.info()?.order.join(', ') ?? '—', 'DOM order': domOrder(made.el).join(', ') });
    const made = box({
      html: FIVE,
      options: { breaks: BREAKS },
      before(el) {
        el.addEventListener('tk-layout', paint);
        el.addEventListener('tk-order', (event) => {
          event.preventDefault();
          const { order } = event.detail;
          clearTimeout(timer);
          timer = window.setTimeout(() => {
            const active = document.activeElement;
            el.append(...order.map((id) => tileOf(el, id)));
            if (active instanceof HTMLElement && el.contains(active)) active.focus({ preventScroll: true });
            paint();
          }, delay);
          queueMicrotask(paint);
        });
      },
      ready(api) {
        api.edit(true);
        paint();
      },
    });
    return {
      element: lab({ label: 'A framework owns the order', stage: [made.element], output: [out.element] }),
      update: (changed) => {
        delay = changed.delay ?? delay;
      },
      destroy() {
        clearTimeout(timer);
        made.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const { el } = await ready(canvasElement);
    const api = wall(el);
    api.edit(true);
    tileOf(el, 'a').focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(domOrder(el).join('')).toBe('abcde');
    await expect(api.info()!.order.join('')).toBe('bacde');
    await waitFor(() => expect(domOrder(el).join('')).toBe('bacde'), { timeout: 3000 });
    await expect(document.activeElement).toBe(tileOf(el, 'a'));
  },
};
