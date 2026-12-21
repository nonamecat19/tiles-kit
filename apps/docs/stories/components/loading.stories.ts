import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  label: string;
  hidden: boolean;
  scale: 's' | 'm' | 'l';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const html = (a: Args) =>
  `<span data-tk="spinner"${tag('scale', a.scale, 'm')} role="status"><span data-part="${a.hidden ? 'word' : 'label'}">${a.label}</span></span>`;

const meta: Meta<Args> = { title: 'Components/Loading', id: 'components-loading', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { label: 'Looking for tiles', hidden: false, scale: 'm' },
  argTypes: {
    label: {
      control: 'text',
      description: 'What is loading. Always needed.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    hidden: flag('Look', 'Only screen readers get the label.', false),
    scale: choice('Look', '16, 22 or 40 px.', ['s', 'm', 'l'], 'm'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent(args.label);
  },
};

export const Skeletons: StoryObj = {
  render: () =>
    '<div class="demo-narrow"><div data-tk="loading" role="status" aria-busy="true"><span data-part="word">Loading people</span><div style="display:flex;gap:12px;align-items:center"><span data-tk="skeleton" data-shape="circle" aria-hidden="true"></span><div style="flex:1"><span data-tk="skeleton" data-shape="line" aria-hidden="true" style="width:48%"></span><span data-tk="skeleton" data-shape="line" aria-hidden="true"></span></div></div></div><span data-tk="skeleton" data-shape="block" aria-hidden="true"></span></div>',
};
