import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  title: string;
  note: string;
  level: 1 | 2 | 3;
  scale: 's' | 'm' | 'l';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const html = (a: Args) => `<div data-tk="header"${tag('scale', a.scale, 'm')}>
  <div data-part="text">
    <h${a.level} data-part="title">${a.title}</h${a.level}>
    <p data-part="note">${a.note}</p>
  </div>
  <div data-part="actions"><button type="button" data-tk="button">Add a room</button></div>
</div>`;

const meta: Meta<Args> = { title: 'Components/Header', id: 'components-header', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { title: 'Rooms', note: 'Every wall you have planned.', level: 2, scale: 'l' },
  argTypes: {
    title: {
      control: 'text',
      description: 'The heading.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    note: {
      control: 'text',
      description: 'A line under the heading.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    level: choice('Content', 'The heading level. It does not change the size.', [1, 2, 3]),
    scale: choice('Look', 'Size of the heading.', ['s', 'm', 'l'], 'm'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole('heading', { name: args.title, level: args.level })).toBeVisible();
  },
};

export const Dividers: StoryObj = {
  render: () =>
    '<div class="demo-narrow"><hr data-tk="divider"><div data-tk="divider"><span>or</span></div><div class="demo-row"><span>Left</span><hr data-tk="divider" aria-orientation="vertical"><span>Right</span></div></div>',
};
