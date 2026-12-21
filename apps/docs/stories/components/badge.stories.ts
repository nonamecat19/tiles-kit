import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  text: string;
  kind: 'none' | 'info' | 'done' | 'warning' | 'error';
  look: 'solid' | 'hot' | 'soft' | 'line' | 'plain';
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const html = (a: Args) =>
  `<span data-tk="badge"${tag('kind', a.kind)}${a.tone === 'none' ? tag('look', a.look, 'solid') : tag('tone', a.tone)}${tag('scale', a.scale, 'm')}>${a.kind === 'none' ? '' : '<span data-part="mark" aria-hidden="true"></span>'}${a.text}</span>`;

const meta: Meta<Args> = { title: 'Components/Badge', id: 'components-badge', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { text: 'Active', kind: 'done', look: 'soft', tone: 'none', scale: 'm' },
  argTypes: {
    text: {
      control: 'text',
      description: 'The text. It has to say what the mark shows.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    kind: choice(
      'Look',
      'The color and the mark: each kind has its own shape.',
      ['none', 'info', 'done', 'warning', 'error'],
      'none',
    ),
    look: choice('Look', 'Works without a tone.', ['solid', 'hot', 'soft', 'line', 'plain'], 'solid'),
    tone: choice('Look', 'Paints it with the colors of this tone.', ['none', 'a', 'b', 'c', 'd'], 'none'),
    scale: choice('Look', 'Height: 20, 24 or 30 px.', ['s', 'm', 'l'], 'm'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(canvasElement.querySelector('[data-tk="badge"]')).toHaveTextContent(args.text);
  },
};

export const Kinds: StoryObj = {
  render: () =>
    `<div style="display:grid;gap:12px"><div class="demo-row"><span data-tk="badge" data-look="soft" data-kind="info"><span data-part="mark" aria-hidden="true"></span>New</span><span data-tk="badge" data-look="soft" data-kind="done"><span data-part="mark" aria-hidden="true"></span>Active</span><span data-tk="badge" data-look="soft" data-kind="warning"><span data-part="mark" aria-hidden="true"></span>Ends soon</span><span data-tk="badge" data-look="soft" data-kind="error"><span data-part="mark" aria-hidden="true"></span>Failed</span></div><div class="demo-row"><span data-tk="badge" data-kind="info"><span data-part="mark" aria-hidden="true"></span>New</span><span data-tk="badge" data-kind="done"><span data-part="mark" aria-hidden="true"></span>Active</span><span data-tk="badge" data-kind="warning"><span data-part="mark" aria-hidden="true"></span>Ends soon</span><span data-tk="badge" data-kind="error"><span data-part="mark" aria-hidden="true"></span>Failed</span></div></div>`,
};

export const Scores: StoryObj = {
  render: () =>
    `<div class="demo-row">${[
      ['done', 87, 'good'],
      ['warning', 62, 'fair'],
      ['error', 31, 'poor'],
    ]
      .map(
        ([kind, score, word]) =>
          `<span data-tk="badge" data-kind="${kind}" role="img" aria-label="Score ${score}, ${word}">${score}</span>`,
      )
      .join('')}</div>`,
};

export const Looks: StoryObj = {
  render: () =>
    `<div class="demo-row"><span data-tk="badge">Solid</span><span data-tk="badge" data-look="hot">Accent</span><span data-tk="badge" data-look="soft">Soft</span><span data-tk="badge" data-look="line">Outline</span><span data-tk="badge" data-look="plain">Plain</span><span data-tk="badge" data-tone="a">Tone a</span><span data-tk="badge" data-tone="b">Tone b</span><span data-tk="badge" data-tone="c">Tone c</span><span data-tk="badge" data-tone="d">Tone d</span></div>`,
};

export const Dots: StoryObj = {
  render: () =>
    `<div class="demo-row"><span data-tk="dot" role="img" aria-label="Unknown"></span><span data-tk="dot" role="img" aria-label="Starting" data-kind="info"></span><span data-tk="dot" role="img" aria-label="Healthy" data-kind="done"></span><span data-tk="dot" role="img" aria-label="Slow" data-kind="warning"></span><span data-tk="dot" role="img" aria-label="Down" data-kind="error"></span></div>`,
};

export const Keys: StoryObj = {
  render: () => '<p>Press <kbd data-tk="kbd">Ctrl</kbd> <kbd data-tk="kbd">K</kbd> to search</p>',
};
