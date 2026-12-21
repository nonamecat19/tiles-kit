import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  kind: 'info' | 'done' | 'warning' | 'error';
  title: string;
  text: string;
  action: boolean;
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const WORDS = { info: 'Information', done: 'Done', warning: 'Warning', error: 'Error' };
const html = (
  a: Args,
) => `<div data-tk="notice" data-kind="${a.kind}"${tag('tone', a.tone)} role="${a.kind === 'error' ? 'alert' : 'status'}">
  <span data-part="mark" aria-hidden="true"></span>
  <div data-part="content">
    <p data-part="title"><span data-part="word">${WORDS[a.kind]}: </span>${a.title}</p>
    <div data-part="text">${a.text}</div>${a.action ? '\n    <div data-part="actions"><button type="button" data-tk="button" data-look="line" data-scale="s">Retry</button></div>' : ''}
  </div>
</div>`;

const meta: Meta<Args> = { title: 'Components/Notice', id: 'components-notice', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: {
    kind: 'error',
    title: 'The rooms did not load',
    text: 'Check the network and try again.',
    action: true,
    tone: 'none',
  },
  argTypes: {
    kind: choice('Content', 'The mark and the color of the edge. An error also has a thicker outline.', [
      'info',
      'done',
      'warning',
      'error',
    ]),
    title: {
      control: 'text',
      description: 'The short message.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    text: { control: 'text', description: 'The details.', table: { category: 'Content', type: { summary: 'string' } } },
    action: flag('Content', 'A row of buttons.', false),
    tone: choice('Look', 'Paints it with the colors of this tone.', ['none', 'a', 'b', 'c', 'd'], 'none'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole(args.kind === 'error' ? 'alert' : 'status')).toHaveTextContent(
      args.title,
    );
  },
};

export const Kinds: StoryObj = {
  render: () =>
    `<div class="demo-narrow"><div data-tk="notice" data-kind="info" role="status"><span data-part="mark" aria-hidden="true"></span><div data-part="content"><p data-part="title"><span data-part="word">Information: </span>A new version is out</p><div data-part="text">Reload the page to get it.</div></div></div><div data-tk="notice" data-kind="done" role="status"><span data-part="mark" aria-hidden="true"></span><div data-part="content"><p data-part="title"><span data-part="word">Done: </span>The wall is saved</p><div data-part="text">Anyone with the link sees it.</div></div></div><div data-tk="notice" data-kind="warning" role="status"><span data-part="mark" aria-hidden="true"></span><div data-part="content"><p data-part="title"><span data-part="word">Warning: </span>The link ends tomorrow</p><div data-part="text">Make a new one to keep sharing.</div></div></div><div data-tk="notice" data-kind="error" role="alert"><span data-part="mark" aria-hidden="true"></span><div data-part="content"><p data-part="title"><span data-part="word">Error: </span>The rooms did not load</p><div data-part="text">Check the network and try again.</div><div data-part="actions"><button type="button" data-tk="button" data-look="line" data-scale="s">Retry</button></div></div></div></div>`,
};

export const Empty: StoryObj = {
  render: () =>
    `<div data-tk="empty"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"></path></svg><p data-part="title">No rooms yet</p><div data-part="text">Add the first one to plan its wall.</div><div data-part="actions"><button type="button" data-tk="button">Add a room</button></div></div>`,
};
