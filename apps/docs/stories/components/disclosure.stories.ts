import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { unique } from '../../src/showcase/markup.ts';
import { details } from './disclosure.sample.ts';
import './overlays.css';

interface Args {
  look: 'lines' | 'cards';
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
  group: boolean;
}

const html = (a: Args, name: string) =>
  details(
    a.group ? name : '',
    [
      a.look === 'cards' && ' data-look="cards"',
      a.tone !== 'none' && ` data-tone="${a.tone}"`,
      a.scale !== 'm' && ` data-scale="${a.scale}"`,
    ]
      .filter(Boolean)
      .join(''),
  );

const meta: Meta<Args> = {
  title: 'Components/Disclosure',
  id: 'components-disclosure',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { look: 'lines', tone: 'none', scale: 'm', group: true },
  argTypes: {
    look: choice('Look', 'Lines between the items or separate items.', ['lines', 'cards'], 'lines'),
    tone: choice('Look', 'Paints each item like a tile of this tone.', ['none', 'a', 'b', 'c', 'd'], 'none'),
    scale: choice('Look', 'Least height of the heading: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    group: flag('Behavior', 'A shared `name` keeps only one open.', true),
  },
  render: (args) => {
    const element = document.createElement('div');
    element.className = 'overlay-narrow';
    element.innerHTML = html(args, unique('questions'));
    return element;
  },
  parameters: {
    docs: {
      source: { transform: (_: string, context: { args: Args }) => html(context.args, 'questions'), language: 'html' },
    },
  },
  play: async ({ canvasElement, args }) => {
    const [first, second] = canvasElement.querySelectorAll('details');
    await expect(first!.open).toBe(true);
    await userEvent.click(within(canvasElement).getByText('Can I move a tile later?'));
    await expect(second!.open).toBe(true);
    if (args.group) await expect(first!.open).toBe(false);
  },
};
