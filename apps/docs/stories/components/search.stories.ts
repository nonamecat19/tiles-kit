import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { fieldHtml, mounted, searchHtml, source, text } from '../../src/showcase/controls.ts';
import './trial.css';

interface Args {
  label: string;
  value: string;
  placeholder: string;
  scale: 's' | 'm' | 'l';
  disabled: boolean;
}

const html = (a: Args) =>
  fieldHtml(
    a.label,
    'find',
    searchHtml('find', `value="${a.value}" placeholder="${a.placeholder}"${a.disabled ? ' disabled' : ''}`, a.scale),
  );

const meta: Meta<Args> = { title: 'Components/Search', id: 'components-search', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { label: 'Find a room', value: 'Kitchen', placeholder: 'Name or floor', scale: 'm', disabled: false },
  argTypes: {
    label: text('Label text.'),
    value: text('The starting value.'),
    placeholder: text('Shown while the input is empty.'),
    scale: choice('Look', 'Height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: mounted(html),
  parameters: source(html),
  play: async ({ canvasElement, args }) => {
    if (args.disabled || !args.value) return;
    const view = within(canvasElement);
    const input = view.getByRole<HTMLInputElement>('searchbox', { name: args.label });
    await userEvent.click(view.getByRole('button', { name: 'Clear' }));
    await expect(input).toHaveValue('');
    await expect(input).toHaveFocus();
    await userEvent.type(input, args.value);
    await userEvent.keyboard('{Escape}');
    await expect(input).toHaveValue('');
    await userEvent.type(input, args.value);
  },
};
