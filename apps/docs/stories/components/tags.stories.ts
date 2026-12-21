import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { fieldHtml, mounted, source, tagsHtml, text } from '../../src/showcase/controls.ts';
import './trial.css';

interface Args {
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  scale: 's' | 'm' | 'l';
  required: boolean;
  disabled: boolean;
}

const html = (a: Args) =>
  fieldHtml(
    a.label,
    'skills',
    tagsHtml(
      'skills',
      `name="skills" value="${a.value}" placeholder="${a.placeholder}"${a.required ? ' required' : ''}${a.disabled ? ' disabled' : ''}`,
      a.scale,
    ),
    a.hint,
  );

const meta: Meta<Args> = { title: 'Components/Tags', id: 'components-tags', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: {
    label: 'Skills',
    hint: 'Enter or a comma adds one',
    value: 'React, CSS, TypeScript',
    placeholder: 'Type a skill',
    scale: 'm',
    required: false,
    disabled: false,
  },
  argTypes: {
    label: text('Label text.'),
    hint: text('Help under the control.'),
    value: text('The first tags, with commas between them.'),
    placeholder: text('Shown while there are no tags.'),
    scale: choice('Look', 'Height of one row: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    required: flag('State', 'At least one tag.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: mounted(html),
  parameters: source(html),
  play: async ({ canvasElement, args }) => {
    if (args.disabled) return;
    const view = within(canvasElement);
    const count = canvasElement.querySelectorAll('[data-part="tag"]').length;
    const input = view.getByRole('textbox', { name: args.label });
    await userEvent.type(input, 'Go{Enter}');
    await expect(view.getByRole('button', { name: 'Remove Go' })).toBeVisible();
    await userEvent.type(input, '{Backspace}');
    await expect(canvasElement.querySelectorAll('[data-part="tag"]')).toHaveLength(count);
  },
};

export const States: StoryObj = {
  render: mounted(() =>
    [
      fieldHtml('Many tags', 'st-many', tagsHtml('st-many', 'value="Kitchen, Hall, Bathroom, Study, Garden, Attic"')),
      fieldHtml('Read only', 'st-read', tagsHtml('st-read', 'value="Kitchen, Hall" readonly')),
      fieldHtml('Disabled', 'st-off', tagsHtml('st-off', 'value="Kitchen, Hall" disabled')),
    ].join('\n'),
  ),
};
