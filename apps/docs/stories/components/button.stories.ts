import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { PLUS } from '../../src/showcase/markup.ts';
import './trial.css';

interface Args {
  text: string;
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  look: 'solid' | 'hot' | 'soft' | 'line' | 'plain';
  kind: 'none' | 'done' | 'warning' | 'error';
  scale: 's' | 'm' | 'l';
  icon: boolean;
  wide: boolean;
  pressed: boolean;
  busy: boolean;
  disabled: boolean;
  onClick?: () => void;
}

const html = (a: Args) => {
  const attributes = [
    a.tone !== 'none' && `data-tone="${a.tone}"`,
    a.tone === 'none' && a.look !== 'solid' && `data-look="${a.look}"`,
    a.tone === 'none' && a.kind !== 'none' && `data-kind="${a.kind}"`,
    a.scale !== 'm' && `data-scale="${a.scale}"`,
    a.wide && 'data-wide',
    a.pressed && 'aria-pressed="true"',
    a.busy && 'aria-busy="true"',
    a.disabled && 'disabled',
  ].filter(Boolean);
  return `<button type="button" data-tk="button"${attributes.map((x) => ` ${x}`).join('')}>${a.icon ? PLUS : ''}<span>${a.text}</span></button>`;
};

const meta: Meta<Args> = {
  title: 'Components/Button',
  id: 'components-button',
  tags: ['!autodocs'],
  args: {
    text: 'Add a tile',
    tone: 'b',
    look: 'solid',
    kind: 'none',
    scale: 'm',
    icon: false,
    wide: false,
    pressed: false,
    busy: false,
    disabled: false,
    onClick: fn(),
  },
  argTypes: {
    text: { control: 'text', description: 'Button text.', table: { category: 'Content', type: { summary: 'string' } } },
    icon: flag('Content', 'An icon before the text.', false),
    tone: choice(
      'Look',
      'Paints the button like a tile of this tone: body, rim, shadow and press come from the theme.',
      ['none', 'a', 'b', 'c', 'd'],
    ),
    look: choice(
      'Look',
      'Works without a tone and takes the colors of the place where the button stands.',
      ['solid', 'hot', 'soft', 'line', 'plain'],
      'solid',
    ),
    kind: choice('Look', 'Status color. Works without a tone.', ['none', 'done', 'warning', 'error'], 'none'),
    scale: choice('Look', 'Height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    wide: flag('Look', 'Full width.', false),
    pressed: flag('State', '`aria-pressed` of a toggle button.', false),
    busy: flag('State', '`aria-busy` while the action runs.', false),
    disabled: flag('State', 'The native `disabled`.', false),
    onClick: { table: { disable: true } },
  },
};

export default meta;

export const Playground: StoryObj<Args> = {
  render: (args) => {
    const element = document.createElement('div');
    element.innerHTML = html(args);
    element.firstElementChild!.addEventListener('click', () => args.onClick?.());
    return element;
  },
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    const target = within(canvasElement).getByRole('button');
    target.focus();
    await userEvent.keyboard('{Enter}');
    if (!args.disabled) await expect(args.onClick).toHaveBeenCalled();
  },
};

const sheet = (content: string): string => `<div class="demo-row">${content}</div>`;

export const Tones: StoryObj = {
  render: () =>
    sheet(
      ['a', 'b', 'c', 'd']
        .map((t) => `<button type="button" data-tk="button" data-tone="${t}">Tone ${t}</button>`)
        .join(''),
    ),
};

export const Looks: StoryObj = {
  render: () =>
    sheet(
      [
        ['', 'Solid'],
        ['hot', 'Accent'],
        ['soft', 'Soft'],
        ['line', 'Outline'],
        ['plain', 'Plain'],
      ]
        .map(
          ([look, name]) =>
            `<button type="button" data-tk="button"${look ? ` data-look="${look}"` : ''}>${name}</button>`,
        )
        .join(''),
    ),
};

export const Kinds: StoryObj = {
  render: () =>
    `<div style="display:grid;gap:12px">${['', 'soft', 'line', 'plain']
      .map((look) =>
        sheet(
          [
            ['done', 'Approve'],
            ['warning', 'Pause'],
            ['error', 'Delete'],
          ]
            .map(
              ([kind, name]) =>
                `<button type="button" data-tk="button"${look ? ` data-look="${look}"` : ''} data-kind="${kind}">${name}</button>`,
            )
            .join(''),
        ),
      )
      .join('')}</div>`,
};

export const Sizes: StoryObj = {
  render: () =>
    sheet(
      `<button type="button" data-tk="button" data-tone="c" data-scale="s">36 px</button><button type="button" data-tk="button" data-tone="c">44 px</button><button type="button" data-tk="button" data-tone="c" data-scale="l">56 px</button><button type="button" data-tk="button" data-tone="a" data-icon aria-label="Add">${PLUS}</button>`,
    ),
};

export const States: StoryObj = {
  render: () =>
    sheet(
      '<button type="button" data-tk="button" data-look="line" aria-pressed="true">Pressed</button><button type="button" data-tk="button" data-look="line" aria-pressed="false">Not pressed</button><button type="button" data-tk="button" data-tone="c" aria-busy="true"><span>Saving</span></button><button type="button" data-tk="button" data-tone="c" disabled>Disabled</button>',
    ),
};
