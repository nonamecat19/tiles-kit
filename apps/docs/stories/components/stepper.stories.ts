import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import { fieldHtml, mounted, source, stepperHtml, text } from '../../src/showcase/controls.ts';
import './trial.css';

interface Args {
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  scale: 's' | 'm' | 'l';
  disabled: boolean;
}

const html = (a: Args) =>
  fieldHtml(
    a.label,
    'guests',
    stepperHtml(
      'guests',
      `min="${a.min}" max="${a.max}" step="${a.step}" value="${a.value}"${a.disabled ? ' disabled' : ''}`,
      a.scale,
    ),
    a.hint,
  );

const meta: Meta<Args> = { title: 'Components/Stepper', id: 'components-stepper', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { label: 'Guests', hint: 'Up to 12', min: 1, max: 12, step: 1, value: 2, scale: 'm', disabled: false },
  argTypes: {
    label: text('Label text.'),
    hint: text('Help under the control.'),
    min: range('Value', 'The native `min`.', [0, 10, 1]),
    max: range('Value', 'The native `max`.', [10, 100, 1]),
    step: range('Value', 'The native `step`.', [1, 10, 1], 1),
    value: range('Value', 'The starting value.', [0, 100, 1]),
    scale: choice('Look', 'Height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: mounted(html),
  parameters: source(html),
  play: async ({ canvasElement, args }) => {
    if (args.disabled || args.value + args.step > args.max) return;
    const view = within(canvasElement);
    const input = view.getByRole<HTMLInputElement>('spinbutton', { name: args.label });
    const before = input.valueAsNumber;
    await userEvent.click(view.getByRole('button', { name: 'Increase' }));
    await expect(input.valueAsNumber).toBe(before + args.step);
    await userEvent.click(view.getByRole('button', { name: 'Decrease' }));
    await expect(input.valueAsNumber).toBe(before);
  },
};

export const States: StoryObj = {
  render: mounted(() =>
    [
      fieldHtml('At the limit', 'st-low', stepperHtml('st-low', 'min="0" max="9" value="0"')),
      fieldHtml('Error', 'st-bad', stepperHtml('st-bad', 'max="9" value="12" aria-invalid="true"')).replace(
        /<\/div>$/,
        '  <p data-part="error">At most 9</p>\n</div>',
      ),
      fieldHtml('Disabled', 'st-off', stepperHtml('st-off', 'value="3" disabled')),
    ].join('\n'),
  ),
};
