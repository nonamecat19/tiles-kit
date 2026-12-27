import type { Meta, StoryObj } from '@storybook/html-vite';
import { mount } from '@tiles-kit/components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { openButton, unique } from '../../src/showcase/markup.ts';
import { sheetHtml } from './sheet.sample.ts';

interface Args {
  side: 'start' | 'end' | 'bottom';
  tone: 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
}

const attributes = (a: Args) =>
  `data-side="${a.side}" data-tone="${a.tone}"${a.scale === 'm' ? '' : ` data-scale="${a.scale}"`}`;

const meta: Meta<Args> = {
  title: 'Components/Sheet',
  id: 'components-sheet',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { side: 'end', tone: 'c', scale: 'm' },
  argTypes: {
    side: choice('Look', 'The edge of the screen.', ['start', 'end', 'bottom']),
    tone: choice('Look', 'The tile tone that paints the sheet.', ['a', 'b', 'c', 'd']),
    scale: choice(
      'Look',
      'Width: 320, 420 or 640 px at the side, 480, 640 or 960 px at the bottom.',
      ['s', 'm', 'l'],
      'm',
    ),
  },
  render: live((args) => {
    const element = document.createElement('div');
    const id = unique('sheet');
    let page: { destroy(): void } | undefined;
    const paint = (now: Args) => {
      page?.destroy();
      element.innerHTML = openButton(id, 'Room settings') + sheetHtml(id, attributes(now));
      page = mount(element);
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => page?.destroy(),
    };
  }),
  parameters: {
    docs: {
      source: {
        transform: (_: string, context: { args: Args }) =>
          `${openButton('room', 'Room settings')}\n\n${sheetHtml('room', attributes(context.args))}`,
        language: 'html',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole('button', { name: 'Room settings' });
    const box = canvasElement.querySelector('dialog')!;
    await userEvent.click(opener);
    await waitFor(() => expect(box.open && !box.hasAttribute('data-moving')).toBe(true), { timeout: 4000 });
    await expect(Math.round(innerHeight - box.getBoundingClientRect().bottom)).toBe(8);
    await userEvent.click(within(box).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(box.open).toBe(false), { timeout: 4000 });
    await expect(document.activeElement).toBe(opener);
  },
};
