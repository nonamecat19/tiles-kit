import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import { fieldHtml, mounted, ratedHtml, ratingHtml, source, text } from '../../src/showcase/controls.ts';
import './trial.css';

interface Args {
  label: string;
  hint: string;
  value: number;
  empty: boolean;
  scale: 's' | 'm' | 'l';
  disabled: boolean;
}

const html = (a: Args) =>
  fieldHtml(
    a.label,
    'taste',
    ratingHtml('taste', {
      value: a.value,
      empty: a.empty,
      scale: a.scale,
      attributes: a.disabled ? 'disabled' : '',
    }),
    a.hint,
  );

const meta: Meta<Args> = { title: 'Components/Rating', id: 'components-rating', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { label: 'Taste', hint: 'Five is the best', value: 3, empty: true, scale: 'm', disabled: false },
  argTypes: {
    label: text('Label text. It names the group.'),
    hint: text('Help under the control.'),
    value: range('Value', 'The star that is checked at the start.', [0, 5, 1]),
    empty: flag('Look', 'A first radio button that takes the rating back.', false),
    scale: choice('Look', 'Height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    disabled: flag('State', 'The native `disabled` on every star.', false),
  },
  render: mounted(html),
  parameters: source(html),
  play: async ({ canvasElement, args }) => {
    if (args.disabled) return;
    const view = within(canvasElement);
    await expect(view.getByRole('radiogroup', { name: args.label })).toBeVisible();
    await userEvent.click(view.getByRole('radio', { name: '4 of 5' }));
    await expect(view.getByRole('radio', { name: '4 of 5' })).toBeChecked();
  },
};

export const ReadOnly: StoryObj = {
  name: 'Read only',
  render: () => `<div class="demo-row">${ratedHtml(4.5, 's')}${ratedHtml(3.2)}${ratedHtml(5, 'l')}</div>`,
};
