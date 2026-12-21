import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  caption: string;
  value: string;
  delta: string;
  trend: 'up' | 'down';
  kind: 'by trend' | 'info' | 'done' | 'warning' | 'error';
  scale: 's' | 'm' | 'l';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const html = (a: Args) => `<div data-tk="stat"${tag('scale', a.scale, 'm')}>
  <span data-part="caption">${a.caption}</span>
  <span data-part="value">${a.value}</span>
  <span data-part="delta" data-trend="${a.trend}"${tag('kind', a.kind, 'by trend')}><span data-part="word">${a.trend === 'up' ? 'Up' : 'Down'} </span><span>${a.delta}</span></span>
</div>`;

const meta: Meta<Args> = { title: 'Components/Stat', id: 'components-stat', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { caption: 'Tiles laid', value: '1,284', delta: '12% this week', trend: 'up', kind: 'by trend', scale: 'm' },
  argTypes: {
    caption: {
      control: 'text',
      description: 'What is counted.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    value: {
      control: 'text',
      description: 'The number, already formatted.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    delta: { control: 'text', description: 'The change.', table: { category: 'Content', type: { summary: 'string' } } },
    trend: choice('Content', 'The arrow. Write the same in the hidden word.', ['up', 'down']),
    kind: choice(
      'Look',
      'Color of the arrow, if the trend does not say it.',
      ['by trend', 'info', 'done', 'warning', 'error'],
      'by trend',
    ),
    scale: choice('Look', 'Size of the number.', ['s', 'm', 'l'], 'm'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByText(args.value)).toBeVisible();
  },
};

export const Kinds: StoryObj = {
  render: () =>
    `<div class="demo-row">${[
      ['Income', '€ 2,400', 'up', '', '12%'],
      ['Expenses', '€ 940', 'up', 'error', '8%'],
      ['Open tasks', '6', 'down', 'done', '3'],
      ['Visitors', '310', 'up', 'info', '5%'],
    ]
      .map(
        ([caption, value, trend, kind, delta]) =>
          `<div data-tk="stat"><span data-part="caption">${caption}</span><span data-part="value">${value}</span><span data-part="delta" data-trend="${trend}"${kind ? ` data-kind="${kind}"` : ''}><span data-part="word">${trend === 'up' ? 'Up' : 'Down'} </span><span>${delta}</span></span></div>`,
      )
      .join('')}</div>`,
};

export const InCards: StoryObj = {
  render: () =>
    `<div class="demo-row"><div data-tk="card" data-tone="c"><div data-tk="stat"><span data-part="caption">Tiles laid</span><span data-part="value">1,284</span><span data-part="delta" data-trend="up"><span data-part="word">Up </span><span>12%</span></span><span data-part="icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 8v4l3 2"></path></svg></span></div></div><div data-tk="card" data-tone="b"><div data-tk="stat"><span data-part="caption">Hours left</span><span data-part="value">6</span><span data-part="delta" data-trend="down"><span data-part="word">Down </span><span>2 h</span></span></div></div></div>`,
};
