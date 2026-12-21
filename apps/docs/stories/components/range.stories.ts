import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import { fieldHtml, mounted, rangeHtml, source, text } from '../../src/showcase/controls.ts';
import './trial.css';

interface Args {
  label: string;
  hint: string;
  low: number;
  high: number;
  step: number;
  scale: 's' | 'm' | 'l';
  disabled: boolean;
}

const OUTPUT = '<output data-part="value"></output>';
const GAP = 10;

const html = (a: Args) =>
  fieldHtml(
    a.label,
    'price',
    rangeHtml('price', [a.low, a.high], `name="price" step="${a.step}"${a.disabled ? ' disabled' : ''}`, a.scale),
    a.hint,
    OUTPUT,
  );

const meta: Meta<Args> = { title: 'Components/Range', id: 'components-range', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { label: 'Price', hint: 'At least 10 apart', low: 20, high: 70, step: 5, scale: 'm', disabled: false },
  argTypes: {
    label: text('Label text. It names the pair.'),
    hint: text('Help under the control.'),
    low: range('Value', 'The starting lower value.', [0, 100, 5]),
    high: range('Value', 'The starting upper value.', [0, 100, 5]),
    step: range('Value', 'The native `step`.', [1, 25, 1], 1),
    scale: choice('Look', 'Scales the track and the thumbs.', ['s', 'm', 'l'], 'm'),
    disabled: flag('State', 'The native `disabled` on both inputs.', false),
  },
  render: mounted(html, { range: { gap: GAP, format: (value) => `${value} €` } }),
  parameters: source(html),
  play: async ({ canvasElement, args }) => {
    if (args.disabled || args.high - args.low < GAP) return;
    const view = within(canvasElement);
    const low = view.getByRole<HTMLInputElement>('slider', { name: 'From' });
    const high = view.getByRole<HTMLInputElement>('slider', { name: 'To' });
    const before = low.value;
    low.value = '100';
    low.dispatchEvent(new Event('input', { bubbles: true }));
    await expect(high.valueAsNumber - low.valueAsNumber).toBeGreaterThanOrEqual(GAP);
    low.value = before;
    await expect(canvasElement.querySelector('output')).toHaveTextContent(`${low.value} € – ${high.value} €`);
  },
};

export const FormReset: StoryObj = {
  name: 'Form reset',
  render: mounted(
    () =>
      `<form class="demo-narrow">${fieldHtml('Hours', 'hours', rangeHtml('hours', [9, 18], 'name="hours" min="0" max="24"'), '', OUTPUT)}<div class="demo-row"><button type="reset" data-tk="button" data-look="line">Reset</button></div></form>`,
    { range: { text: (low, high) => `${low}:00 to ${high}:00` } },
  ),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    view.getByRole<HTMLInputElement>('slider', { name: 'From' }).value = '3';
    await expect(canvasElement.querySelector('output')).toHaveTextContent('3:00 to 18:00');
    await userEvent.click(view.getByRole('button', { name: 'Reset' }));
    await expect(view.getByRole('slider', { name: 'From' })).toHaveValue('9');
  },
};
