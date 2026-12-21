import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  title: string;
  note: string;
  text: string;
  footer: string;
  look: 'soft' | 'line';
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const html = (
  a: Args,
) => `<div data-tk="card"${a.tone === 'none' ? tag('look', a.look, 'soft') : tag('tone', a.tone)}${tag('scale', a.scale, 'm')}>
  <div data-tk="header" data-scale="s">
    <div data-part="text">
      <h3 data-part="title">${a.title}</h3>
      <p data-part="note">${a.note}</p>
    </div>
    <div data-part="actions"><button type="button" data-tk="button" data-look="soft" data-scale="s">Edit</button></div>
  </div>
  <div data-part="body">${a.text}</div>
  <div data-part="footer">${a.footer}</div>
</div>`;

const meta: Meta<Args> = { title: 'Components/Card', id: 'components-card', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: {
    title: 'Kitchen',
    note: 'Four tiles',
    text: 'The wall by the window is ready.',
    footer: 'Changed today',
    look: 'soft',
    tone: 'c',
    scale: 'm',
  },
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
    text: { control: 'text', description: 'The content.', table: { category: 'Content', type: { summary: 'string' } } },
    footer: {
      control: 'text',
      description: 'The last line.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    look: choice('Look', 'Works without a tone.', ['soft', 'line'], 'soft'),
    tone: choice('Look', 'Paints it with the colors of this tone.', ['none', 'a', 'b', 'c', 'd'], 'none'),
    scale: choice('Look', 'Padding: 0.7, 1 or 1.4 of the padding of the theme.', ['s', 'm', 'l'], 'm'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole('heading', { name: args.title })).toBeVisible();
  },
};

export const Interactive: StoryObj = {
  render: () =>
    `<div class="demo-narrow"><a href="#card" data-tk="card" data-tone="c"><span data-tk="header" data-scale="s"><span data-part="text"><span data-part="title">A link</span><span data-part="note">Opens the room</span></span></span></a><button type="button" data-tk="card" aria-pressed="true"><span data-tk="header" data-scale="s"><span data-part="text"><span data-part="title">A button</span><span data-part="note">Selected</span></span></span></button><button type="button" data-tk="card" disabled><span data-tk="header" data-scale="s"><span data-part="text"><span data-part="title">A button</span><span data-part="note">Disabled</span></span></span></button></div>`,
};

export const Tones: StoryObj = {
  render: () =>
    `<div class="demo-narrow"><div data-tk="card" data-tone="a"><div data-part="body">Tone a</div></div><div data-tk="card" data-tone="b"><div data-part="body">Tone b</div></div><div data-tk="card" data-tone="c"><div data-part="body">Tone c</div></div><div data-tk="card" data-tone="d"><div data-part="body">Tone d</div></div></div>`,
};
