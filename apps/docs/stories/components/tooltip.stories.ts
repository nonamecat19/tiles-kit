import type { Meta, StoryObj } from '@storybook/html-vite';
import { tooltip } from '@tiles-kit/components';
import type { Tooltip } from '@tiles-kit/components';
import { wall } from '@tiles-kit/core';
import type { Wall } from '@tiles-kit/core';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, range } from '../../src/argtypes.ts';
import { live } from '../../src/lab/index.ts';
import { PLUS, SEARCH, unique } from './markup.ts';
import './trial.css';
import './tooltip.css';

interface Args {
  text: string;
  side: 'top' | 'bottom' | 'start' | 'end';
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  delay: number;
}

const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"></path></svg>';
const LINK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"></path></svg>';

const tip = (id: string, text: string, { side = 'top', tone = 'none' }: { side?: string; tone?: string } = {}) =>
  `<span id="${id}" data-tk="tooltip" popover="manual"${side !== 'top' ? ` data-side="${side}"` : ''}${tone !== 'none' ? ` data-tone="${tone}"` : ''}>${text}</span>`;
const html = (id: string, a: Pick<Args, 'text' | 'side' | 'tone'>) =>
  `<button type="button" data-tk="button" data-tone="c" aria-describedby="${id}">Share</button>\n${tip(id, a.text, a)}`;

const mounted = (content: () => string) =>
  live(() => {
    const element = document.createElement('div');
    element.innerHTML = content();
    const all: Tooltip[] = [...element.querySelectorAll<HTMLElement>('[data-tk="tooltip"]')].map((el) => tooltip(el));
    let walls: Wall[] = [];
    const frame = requestAnimationFrame(() => {
      walls = [...element.querySelectorAll<HTMLElement>('[data-wall]')].map((w) => wall(w, { cols: 4, aspect: 0.8 }));
    });
    return {
      element,
      destroy() {
        cancelAnimationFrame(frame);
        for (const one of [...all, ...walls]) one.destroy();
      },
    };
  });

const meta: Meta<Args> = {
  title: 'Components/Tooltip',
  id: 'components-tooltip',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { text: 'Copies a link to this wall', side: 'top', tone: 'none', delay: 500 },
  argTypes: {
    text: {
      control: 'text',
      description: 'Text of the tooltip.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    side: choice(
      'Look',
      'Wanted side. If there is no room, the opposite side is used.',
      ['top', 'bottom', 'start', 'end'],
      'top',
    ),
    tone: choice(
      'Look',
      'Paints it like a tile. Without a tone it is inverted against the page.',
      ['none', 'a', 'b', 'c', 'd'],
      'none',
    ),
    delay: range('Behavior', 'Time under the pointer before it appears.', [0, 1500, 50], 500, 'ms'),
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.className = 'tooltip-stage';
    const id = unique('tip');
    let api: Tooltip | undefined;
    const paint = (now: Args) => {
      api?.destroy();
      element.innerHTML = html(id, { ...now, text: '' });
      const el = element.querySelector<HTMLElement>('[data-tk="tooltip"]')!;
      el.textContent = now.text;
      api = tooltip(el, { delay: now.delay });
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => api?.destroy(),
    };
  }),
  parameters: {
    docs: {
      source: { transform: (_: string, context: { args: Args }) => html('share-tip', context.args), language: 'html' },
    },
  },
  play: async ({ canvasElement }) => {
    const target = within(canvasElement).getByRole('button');
    const box = canvasElement.querySelector<HTMLElement>('[data-tk="tooltip"]')!;
    await userEvent.tab();
    await expect(document.activeElement).toBe(target);
    await expect(box.matches(':popover-open')).toBe(true);
    await expect(target).toHaveAccessibleDescription(box.textContent!);
    await userEvent.keyboard('{Escape}');
    await expect(box.matches(':popover-open')).toBe(false);
    await expect(document.activeElement).toBe(target);
  },
};

export const Toolbar: StoryObj = {
  render: mounted(() => {
    const id = unique('bar');
    const items = [
      ['Add a tile', PLUS],
      ['Find a tile', SEARCH],
      ['Copy the link', LINK],
      ['Delete the wall', TRASH],
    ] as const;
    return `<div class="tooltip-stage"><div class="demo-row" role="group" aria-label="Wall actions">${items.map(([text, icon], i) => `<button type="button" data-tk="button" data-tone="c" data-icon aria-labelledby="${id}-${i}">${icon}</button>${tip(`${id}-${i}`, text)}`).join('')}</div></div>`;
  }),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    const open = () =>
      [...canvasElement.querySelectorAll('[data-tk="tooltip"]:popover-open')].map((e) => e.textContent).join();
    await userEvent.hover(view.getByRole('button', { name: 'Add a tile' }));
    await waitFor(() => expect(open()).toBe('Add a tile'), { timeout: 2000 });
    await userEvent.hover(view.getByRole('button', { name: 'Find a tile' }));
    await expect(open()).toBe('Find a tile');
    await userEvent.unhover(view.getByRole('button', { name: 'Find a tile' }));
    await waitFor(() => expect(open()).toBe(''), { timeout: 2000 });
  },
};

export const Tones: StoryObj = {
  render: mounted(() => {
    const id = unique('tone');
    return `<div class="tooltip-stage"><div class="demo-row">${['none', 'a', 'b', 'c', 'd'].map((tone) => `<button type="button" data-tk="button" data-look="line" aria-describedby="${id}-${tone}">${tone === 'none' ? 'Default' : `Tone ${tone}`}</button>${tip(`${id}-${tone}`, 'Copies a link', { tone })}`).join('')}</div></div>`;
  }),
};

export const Sides: StoryObj = {
  render: mounted(() => {
    const id = unique('side');
    return `<div class="tooltip-stage tooltip-sides">${['top', 'bottom', 'start', 'end'].map((side) => `<button type="button" data-tk="button" data-look="line" aria-describedby="${id}-${side}">${side[0]!.toUpperCase()}${side.slice(1)}</button>${tip(`${id}-${side}`, 'Copies a link', { side })}`).join('')}</div>`;
  }),
};

export const InTiles: StoryObj = {
  name: 'In tiles',
  render: mounted(() => {
    const id = unique('wall');
    const tile = (n: number, tone: string, title: string, text: string, icon: string) =>
      `<div data-tile="${id}-${n}" data-size="2x2" data-tone="${tone}"><div data-in class="tooltip-corner"><span>${title}</span><button type="button" data-tk="button" data-look="line" data-icon aria-labelledby="${id}-${n}-tip">${icon}</button>${tip(`${id}-${n}-tip`, text)}</div></div>`;
    return `<div class="tooltip-wall"><div data-wall>${tile(1, 'a', 'Hall', 'Add a tile to the hall', PLUS)}${tile(2, 'c', 'Kitchen', 'Find a tile in the kitchen', SEARCH)}</div></div>`;
  }),
  play: async ({ canvasElement }) => {
    const target = await within(canvasElement).findByRole('button', { name: 'Find a tile in the kitchen' });
    const box = target.nextElementSibling as HTMLElement;
    await waitFor(() => expect(canvasElement.querySelector('[data-ready]')).not.toBeNull());
    await userEvent.hover(target);
    await waitFor(() => expect(box.matches(':popover-open')).toBe(true), { timeout: 2000 });
    await waitFor(() => {
      const t = target.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      void expect(Math.min(Math.abs(t.top - b.bottom - 8), Math.abs(b.top - t.bottom - 8))).toBeLessThan(2);
    });
    await userEvent.unhover(target);
  },
};
