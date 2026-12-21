import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { segmentsHtml, source, text } from '../../src/showcase/controls.ts';
import './trial.css';

interface Args {
  legend: string;
  hidden: boolean;
  wide: boolean;
  scale: 's' | 'm' | 'l';
  disabled: boolean;
}

const html = (a: Args) =>
  segmentsHtml(a.legend, ['Day', 'Week', 'Month'], {
    selected: 1,
    hidden: a.hidden,
    wide: a.wide,
    scale: a.scale,
    attributes: a.disabled ? 'disabled' : '',
  });

const meta: Meta<Args> = { title: 'Components/Segments', id: 'components-segments', tags: ['!autodocs'] };

export default meta;

export const Playground: StoryObj<Args> = {
  args: { legend: 'View', hidden: false, wide: false, scale: 'm', disabled: false },
  argTypes: {
    legend: text('Name of the group.'),
    hidden: flag('Look', 'Hides the name from view. Screen readers still read it.', false),
    wide: flag('Look', 'Takes the whole width, all segments grow.', false),
    scale: choice('Look', 'Height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    disabled: flag('State', 'The native `disabled` on every segment.', false),
  },
  render: html,
  parameters: source(html),
  play: async ({ canvasElement, args }) => {
    if (args.disabled) return;
    const view = within(canvasElement);
    view.getByRole('radio', { name: 'Week' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(view.getByRole('radio', { name: 'Month' })).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(view.getByRole('radio', { name: 'Week' })).toBeChecked();
  },
};

export const Several: StoryObj = {
  render: () => segmentsHtml('Days', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], { type: 'checkbox', selected: 2 }),
};
