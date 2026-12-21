import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import './trial.css';

interface Args {
  text: string;
  kind: 'static' | 'toggle' | 'removable';
  pressed: boolean;
  disabled: boolean;
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
}

const tag = (name: string, value: string, none = 'none') => (value === none ? '' : ` data-${name}="${value}"`);
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"></path></svg>';
const html = (a: Args) => {
  const look = `${tag('tone', a.tone)}${tag('scale', a.scale, 'm')}`;
  const label = `<span data-part="label">${a.text}</span>`;
  const off = a.disabled ? ' disabled' : '';
  if (a.kind === 'toggle')
    return `<button type="button" data-tk="chip"${look} aria-pressed="${a.pressed}"${off}>${label}</button>`;
  if (a.kind === 'static') return `<span data-tk="chip"${look}>${label}</span>`;
  return `<span data-tk="chip"${look}>${label}<button type="button" data-part="remove" aria-label="Remove ${a.text}"${off}>${CROSS}</button></span>`;
};

const meta: Meta<Args> = { title: 'Components/Chip', id: 'components-chip', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { text: 'Remote', kind: 'toggle', pressed: true, disabled: false, tone: 'none', scale: 'm' },
  argTypes: {
    text: { control: 'text', description: 'The label.', table: { category: 'Content', type: { summary: 'string' } } },
    kind: choice('Content', 'A plain label, a toggle button, or a label with a remove button.', [
      'static',
      'toggle',
      'removable',
    ]),
    pressed: flag('State', '`aria-pressed` of a toggle.', false),
    disabled: flag('State', 'The native `disabled` of the button.', false),
    tone: choice('Look', 'Paints it with the colors of this tone.', ['none', 'a', 'b', 'c', 'd'], 'none'),
    scale: choice('Look', 'Height: 28, 36 or 44 px.', ['s', 'm', 'l'], 'm'),
  },
  render: html,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByText(args.text)).toBeVisible();
  },
};

export const Toggles: StoryObj = {
  render: () =>
    `<div class="demo-row"><button type="button" data-tk="chip" aria-pressed="true"><span data-part="label">Remote</span></button><button type="button" data-tk="chip" aria-pressed="false"><span data-part="label">Office</span></button><button type="button" data-tk="chip" aria-pressed="false"><span data-part="label">Part time</span></button></div>`,
};

export const Removable: StoryObj = {
  render: () =>
    `<div class="demo-row"><span data-tk="chip"><span data-part="label">React</span><button type="button" data-part="remove" aria-label="Remove React"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"></path></svg></button></span><span data-tk="chip"><span data-part="label">TypeScript</span><button type="button" data-part="remove" aria-label="Remove TypeScript"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"></path></svg></button></span></div>`,
};

export const Sizes: StoryObj = {
  render: () =>
    `<div class="demo-row"><span data-tk="chip" data-scale="s"><span data-part="label">28 px</span></span><span data-tk="chip"><span data-part="label">36 px</span></span><span data-tk="chip" data-scale="l"><span data-part="label">44 px</span></span><span data-tk="chip"><span data-tk="avatar" aria-hidden="true"><span>AL</span></span><span data-part="label">Ann Lee</span></span></div>`,
};
