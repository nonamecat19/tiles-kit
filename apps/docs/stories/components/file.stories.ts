import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { fieldHtml, mounted, scaled, source, text } from '../../src/showcase/controls.ts';
import './trial.css';

interface Args {
  label: string;
  hint: string;
  look: 'row' | 'drop';
  scale: 's' | 'm' | 'l';
  multiple: boolean;
  disabled: boolean;
}

const html = (a: Args) =>
  fieldHtml(
    a.label,
    'photos',
    `<input type="file" data-tk="file" id="photos"${a.look === 'drop' ? ' data-look="drop"' : ''}${scaled(a.scale)}${a.multiple ? ' multiple' : ''}${a.disabled ? ' disabled' : ''}>`,
    a.hint,
  );

const meta: Meta<Args> = { title: 'Components/File', id: 'components-file', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: {
    label: 'Photos',
    hint: 'You can also drop files here',
    look: 'drop',
    scale: 'm',
    multiple: true,
    disabled: false,
  },
  argTypes: {
    label: text('Label text.'),
    hint: text('Help under the control.'),
    look: choice('Look', '`drop` is a larger target for dropped files.', ['row', 'drop'], 'row'),
    scale: choice('Look', 'Height of a row: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    multiple: flag('Value', 'The native `multiple`. Several names are listed under the control.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: mounted(html),
  parameters: source(html),
  play: async ({ canvasElement, args }) => {
    if (args.disabled || !args.multiple) return;
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(args.label);
    const files = new DataTransfer();
    for (const name of ['hall.jpg', 'kitchen.jpg']) files.items.add(new File([''], name));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await expect(within(canvasElement).getAllByRole('listitem')).toHaveLength(2);
  },
};
