import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { start } from './textarea.sample.ts';
import './trial.css';

interface Args {
  label: string;
  placeholder: string;
  hint: string;
  rows: number;
  scale: 's' | 'm' | 'l';
  maxlength: number;
  required: boolean;
  readonly: boolean;
  disabled: boolean;
}

const html = (a: Args) => {
  const attributes = [
    a.rows !== 3 && `data-rows="${a.rows}"`,
    a.scale !== 'm' && `data-scale="${a.scale}"`,
    a.maxlength > 0 && `maxlength="${a.maxlength}"`,
    a.placeholder && `placeholder="${a.placeholder}"`,
    a.required && 'required',
    a.readonly && 'readonly',
    a.disabled && 'disabled',
  ].filter(Boolean);
  return `<div data-tk="field">
  <label for="note">${a.label}</label>
  <textarea id="note" data-tk="input"${attributes.map((x) => ` ${x}`).join('')}>${a.readonly ? 'Tiles follow the window.' : ''}</textarea>${a.hint ? `\n  <p data-part="hint">${a.hint}</p>` : ''}${a.maxlength > 0 ? '\n  <p data-part="count"></p>' : ''}
</div>`;
};

const meta: Meta<Args> = {
  title: 'Components/Textarea',
  id: 'components-textarea',
  tags: ['!autodocs'],
};

export default meta;

const text = (description: string) => ({
  control: 'text' as const,
  description,
  table: { category: 'Content', type: { summary: 'string' } },
});

const mounted = <A extends object>(markup: (args: A) => string) =>
  live<A>((args) => {
    const element = document.createElement('div');
    element.className = 'demo-narrow';
    let stop = () => {};
    const paint = (now: A) => {
      stop();
      element.innerHTML = markup(now);
      stop = start(element);
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => stop(),
    };
  });

export const Playground: StoryObj<Args> = {
  args: {
    label: 'Note',
    placeholder: 'What is this wall for?',
    hint: 'People you invite see this note',
    rows: 3,
    scale: 'm',
    maxlength: 120,
    required: false,
    readonly: false,
    disabled: false,
  },
  argTypes: {
    label: text('Label text. It is always visible.'),
    placeholder: text('An example of a value. It does not replace the label.'),
    hint: text('Help under the textarea.'),
    rows: range('Textarea', '`data-rows`: the smallest height in lines.', [1, 10, 1], 3),
    scale: choice('Textarea', 'Text size and spacing, as in the input.', ['s', 'm', 'l'], 'm'),
    maxlength: range(
      'Textarea',
      'The native `maxlength`. The counter uses it. Zero removes both in this example.',
      [0, 400, 10],
      0,
    ),
    required: flag('State', 'The native `required`.', false),
    readonly: flag('State', 'The native `readonly`.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: mounted(html),
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args, step }) => {
    if (args.readonly || args.disabled || args.maxlength !== 120) return;
    const area = within(canvasElement).getByLabelText<HTMLTextAreaElement>(args.label);
    const count = canvasElement.querySelector('[data-part="count"]')!;
    const before = area.offsetHeight;
    await step('The counter follows the text', async () => {
      await userEvent.type(area, 'Kitchen');
      await expect(count).toHaveTextContent('113 characters left');
    });
    await step('The field grows with new lines', async () => {
      await userEvent.type(area, '{Enter}Hall{Enter}Bath{Enter}Attic{Enter}Cellar');
      await expect(area.offsetHeight).toBeGreaterThan(before);
    });
    await userEvent.clear(area);
  },
};

export const Growing: StoryObj = {
  render: mounted(
    () => `<div data-tk="field"><label for="grow-1">Message, from one line</label><textarea id="grow-1" data-tk="input" data-rows="1" placeholder="Write a few lines"></textarea></div>
<div data-tk="field"><label for="grow-2">Notes, up to six lines</label><textarea id="grow-2" data-tk="input" data-rows="3" style="max-height: 9.5em">Kitchen
Hall
Bathroom
Attic
Cellar
Garage
Garden</textarea></div>`,
  ),
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByLabelText<HTMLTextAreaElement>('Message, from one line');
    const before = area.offsetHeight;
    await userEvent.type(area, 'One{Enter}Two{Enter}Three');
    await expect(area.offsetHeight).toBeGreaterThan(before);
    await userEvent.clear(area);
    await expect(area.offsetHeight).toBe(before);
  },
};

export const Counter: StoryObj = {
  render: mounted(
    () => `<div data-tk="field">
  <label for="limit">Caption</label>
  <textarea id="limit" data-tk="input" data-rows="2" maxlength="40">Tiles that follow the window</textarea>
  <p data-part="hint">Up to 40 characters</p>
  <p data-part="count"></p>
</div>`,
  ),
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByLabelText('Caption');
    const said = canvasElement.querySelector('[role="status"]')!;
    await userEvent.type(area, '!!');
    await expect(canvasElement.querySelector('[data-part="count"]')).toHaveTextContent('10 characters left');
    await expect(said).toBeEmptyDOMElement();
    await waitFor(() => expect(said).toHaveTextContent('10 characters left'), { timeout: 3000 });
  },
};

export const States: StoryObj = {
  render: () => `<div class="demo-narrow">
<div data-tk="field"><label for="ta-1">Error</label><textarea id="ta-1" data-tk="input" data-rows="2" aria-invalid="true" aria-describedby="ta-1e">ok</textarea><p id="ta-1e" data-part="error">Write at least one sentence</p></div>
<div data-tk="field"><label for="ta-2">Read only</label><textarea id="ta-2" data-tk="input" data-rows="2" readonly>Tiles follow the window. You can select and copy this text.</textarea></div>
<div data-tk="field"><label for="ta-3">Disabled</label><textarea id="ta-3" data-tk="input" data-rows="2" disabled>Tiles follow the window.</textarea></div>
</div>`,
};
