import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import './trial.css';
import './switch.css';

interface Args {
  text: string;
  hint: string;
  side: 'start' | 'end';
  scale: 's' | 'm' | 'l';
  checked: boolean;
  disabled: boolean;
}

const html = (a: Args) => {
  const input = `<input type="checkbox" role="switch" data-tk="switch"${a.checked ? ' checked' : ''}${a.disabled ? ' disabled' : ''}>`;
  const name = `<span>${a.text}</span>`;
  return `<label data-tk="choice"${a.scale === 'm' ? '' : ` data-scale="${a.scale}"`}>
  ${(a.side === 'start' ? [input, name] : [name, input]).join('\n  ')}${a.hint ? `\n  <span data-part="hint">${a.hint}</span>` : ''}
</label>`;
};

const meta: Meta<Args> = {
  title: 'Components/Switch',
  id: 'components-switch',
  tags: ['!autodocs'],
};

export default meta;

const text = (description: string) => ({
  control: 'text' as const,
  description,
  table: { category: 'Content', type: { summary: 'string' } },
});

export const Playground: StoryObj<Args> = {
  args: { text: 'Snap to the grid', hint: '', side: 'start', scale: 'm', checked: false, disabled: false },
  argTypes: {
    text: text('Label text. It names the setting and does not change with the state.'),
    hint: text('A second line. Screen readers read it as part of the name.'),
    side: choice('Look', 'The order in the markup: the switch before or after the text.', ['start', 'end'], 'start'),
    scale: choice('Look', 'Height of the row: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    checked: flag('State', 'The native `checked`.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: (args) => {
    const element = document.createElement('div');
    element.className = 'demo-narrow';
    element.innerHTML = html(args);
    return element;
  },
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    if (args.disabled) return;
    const view = within(canvasElement);
    const control = view.getByRole<HTMLInputElement>('switch');
    const before = control.checked;
    await userEvent.click(view.getByText(args.text));
    await expect(control.checked).toBe(!before);
    control.focus();
    await userEvent.keyboard(' ');
    await expect(control.checked).toBe(before);
  },
};

export const Settings: StoryObj = {
  render: () => `<form class="demo-narrow">
<fieldset data-tk="choices">
  <legend>Editing</legend>
  <label data-tk="choice"><span>Snap to the grid</span><input type="checkbox" role="switch" data-tk="switch" name="snap" checked><span data-part="hint">Tiles stop at whole cells</span></label>
  <label data-tk="choice"><span>Show the seams</span><input type="checkbox" role="switch" data-tk="switch" name="seams"></label>
  <label data-tk="choice"><span>Lock the wall</span><input type="checkbox" role="switch" data-tk="switch" name="lock"></label>
</fieldset>
<div><button type="reset" data-tk="button" data-look="line">Reset</button></div>
</form>`,
  play: async ({ canvasElement, step }) => {
    const view = within(canvasElement);
    const form = canvasElement.querySelector('form')!;
    const names = () => [...new FormData(form).keys()];
    await step('The form contains the switches that are on', async () => {
      await userEvent.click(view.getByRole('switch', { name: 'Lock the wall' }));
      await expect(names()).toEqual(['snap', 'lock']);
    });
    await step('Reset returns the first state', async () => {
      await userEvent.click(view.getByRole('button', { name: 'Reset' }));
      await expect(names()).toEqual(['snap']);
    });
  },
};

export const Tones: StoryObj = {
  render: () =>
    `<div class="switch-tones">${['a', 'b', 'c', 'd']
      .map(
        (tone) =>
          `<div class="switch-tile" data-tk="surface" data-tone="${tone}"><label data-tk="choice"><span>Tone ${tone}, on</span><input type="checkbox" role="switch" data-tk="switch" checked></label><label data-tk="choice"><span>Tone ${tone}, off</span><input type="checkbox" role="switch" data-tk="switch"></label></div>`,
      )
      .join('')}</div>`,
};

export const Sizes: StoryObj = {
  render: () =>
    `<div class="demo-row">${[
      ['s', '36 px'],
      ['m', '44 px'],
      ['l', '56 px'],
    ]
      .map(
        ([scale, name]) =>
          `<label data-tk="choice"${scale === 'm' ? '' : ` data-scale="${scale}"`}><input type="checkbox" role="switch" data-tk="switch" checked><span>${name}</span></label>`,
      )
      .join('')}</div>`,
};

export const States: StoryObj = {
  render: () =>
    `<div class="demo-row">${[
      ['Off', ''],
      ['On', 'checked'],
      ['Disabled', 'disabled'],
      ['Disabled, on', 'disabled checked'],
    ]
      .map(
        ([name, attributes]) =>
          `<label data-tk="choice"><input type="checkbox" role="switch" data-tk="switch" ${attributes}><span>${name}</span></label>`,
      )
      .join('')}</div>`,
};
