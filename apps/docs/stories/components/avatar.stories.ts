import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  name: string;
  initials: string;
  image: boolean;
  square: boolean;
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const PHOTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath fill='%23cfd8dc' d='M0 0h40v40H0z'/%3E%3Cpath fill='%23546e7a' d='M20 8a8 8 0 1 1 0 16a8 8 0 0 1 0-16M4 40a16 14 0 0 1 32 0z'/%3E%3C/svg%3E";
const html = (a: Args) =>
  `<span data-tk="avatar"${a.square ? ' data-square' : ''}${tag('tone', a.tone)}${tag('scale', a.scale, 'm')} role="img" aria-label="${a.name}"><span aria-hidden="true">${a.initials}</span>${a.image ? `<img src="${PHOTO}" alt="">` : ''}</span>`;

const meta: Meta<Args> = { title: 'Components/Avatar', id: 'components-avatar', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { name: 'Ann Lee', initials: 'AL', image: false, square: false, tone: 'b', scale: 'm' },
  argTypes: {
    name: {
      control: 'text',
      description: 'The accessible name.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    initials: {
      control: 'text',
      description: 'One or two letters.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    image: flag('Content', 'An image over the initials.', false),
    square: flag('Look', 'A square with the corners of the theme.', false),
    tone: choice('Look', 'Paints it with the colors of this tone.', ['none', 'a', 'b', 'c', 'd'], 'none'),
    scale: choice('Look', '28, 40 or 64 px.', ['s', 'm', 'l'], 'm'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole('img', { name: args.name })).toBeVisible();
  },
};

export const Contents: StoryObj = {
  render: () =>
    `<div class="demo-row"><span data-tk="avatar" role="img" aria-label="Ann Lee"><span aria-hidden="true">AL</span></span><span data-tk="avatar" role="img" aria-label="Max Rey"><span aria-hidden="true">MR</span><img src="${PHOTO}" alt=""></span><span data-tk="avatar" data-square data-tone="a" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"></path></svg></span></div>`,
};

export const Sizes: StoryObj = {
  render: () =>
    `<div class="demo-row"><span data-tk="avatar" role="img" aria-label="Ann Lee, small" data-scale="s" data-tone="a"><span aria-hidden="true">AL</span></span><span data-tk="avatar" role="img" aria-label="Max Rey, medium" data-tone="b"><span aria-hidden="true">MR</span></span><span data-tk="avatar" role="img" aria-label="Zoe Kay, large" data-scale="l" data-tone="d"><span aria-hidden="true">ZK</span></span></div>`,
};
