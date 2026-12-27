import type { Meta, StoryObj } from '@storybook/html-vite';
import { mount } from '@tiles-kit/components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { unique } from '../../src/showcase/markup.ts';
import { opener } from './menu.sample.ts';
import { popoverHtml } from './popover.sample.ts';
import './overlays.css';

interface Args {
  tone: 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
  side: 'top' | 'bottom' | 'start' | 'end';
  align: 'start' | 'center' | 'end';
}

const attributes = (a: Args) =>
  [
    ` data-tone="${a.tone}"`,
    a.scale !== 'm' && ` data-scale="${a.scale}"`,
    a.side !== 'bottom' && ` data-side="${a.side}"`,
    a.align !== 'center' && ` data-align="${a.align}"`,
  ]
    .filter(Boolean)
    .join('');

const meta: Meta<Args> = {
  title: 'Components/Popover',
  id: 'components-popover',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { tone: 'c', scale: 'm', side: 'bottom', align: 'center' },
  argTypes: {
    tone: choice('Look', 'The tile tone that paints the panel.', ['a', 'b', 'c', 'd']),
    scale: choice('Look', 'Greatest width: 260, 360 or 520 px.', ['s', 'm', 'l'], 'm'),
    side: choice(
      'Place',
      'Wanted side. If there is no room, the opposite side is used.',
      ['top', 'bottom', 'start', 'end'],
      'bottom',
    ),
    align: choice('Place', 'Which edges of the button and the panel meet.', ['start', 'center', 'end'], 'center'),
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.className = 'overlay-stage';
    const id = unique('popover');
    let page: { destroy(): void } | undefined;
    const paint = (now: Args) => {
      page?.destroy();
      element.innerHTML = `${opener(id, 'Filter')}${popoverHtml(id, attributes(now))}`;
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
          `${opener('filters', 'Filter')}\n${popoverHtml('filters', attributes(context.args))}`,
        language: 'html',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    const button = view.getByRole('button', { name: 'Filter' });
    await userEvent.click(button);
    await waitFor(() => expect(view.getByRole('group', { name: 'Filters' })).toBeVisible());
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(view.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'false'));
  },
};
