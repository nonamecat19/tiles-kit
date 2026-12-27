import type { Meta, StoryObj } from '@storybook/html-vite';
import { mount } from '@tiles-kit/components';
import type { Mounted } from '@tiles-kit/components';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { SEARCH } from '../../src/showcase/markup.ts';
import './trial.css';

interface Args {
  label: string;
  type: 'text' | 'email' | 'password' | 'search' | 'number' | 'url' | 'tel';
  placeholder: string;
  hint: string;
  scale: 's' | 'm' | 'l';
  required: boolean;
  readonly: boolean;
  disabled: boolean;
}

const html = (a: Args) => `<div data-tk="field">
  <label>${a.label}</label>
  <input data-tk="input" type="${a.type}"${a.scale === 'm' ? '' : ` data-scale="${a.scale}"`} placeholder="${a.placeholder}"${a.required ? ' required' : ''}${a.readonly ? ' readonly value="Kitchen"' : ''}${a.disabled ? ' disabled' : ''}>${a.hint ? `\n  <p data-part="hint">${a.hint}</p>` : ''}
</div>`;

const meta: Meta<Args> = {
  title: 'Components/Input',
  id: 'components-input',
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
    let page: Mounted | undefined;
    const paint = (now: A) => {
      page?.destroy();
      element.innerHTML = markup(now);
      page = mount(element);
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => page?.destroy(),
    };
  });

export const Playground: StoryObj<Args> = {
  args: {
    label: 'Email',
    type: 'email',
    placeholder: 'ann@example.com',
    hint: 'We send receipts here',
    scale: 'm',
    required: true,
    readonly: false,
    disabled: false,
  },
  argTypes: {
    label: text('Label text. It is always visible.'),
    placeholder: text('An example of a value. It does not replace the label.'),
    hint: text('Help under the input.'),
    type: choice('Input', 'The native type.', ['text', 'email', 'password', 'search', 'number', 'url', 'tel'], 'text'),
    scale: choice('Input', 'Height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    required: flag('State', 'The native `required`.', false),
    readonly: flag('State', 'The native `readonly`.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: mounted(html),
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    if (args.type !== 'email' || args.disabled || args.readonly) return;
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(args.label);
    await userEvent.type(input, 'ann');
    await expect(input).not.toHaveAttribute('aria-invalid');
    await userEvent.tab();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await userEvent.type(input, '@example.com');
    await expect(input).not.toHaveAttribute('aria-invalid');
    await userEvent.clear(input);
  },
};

export const Parts: StoryObj = {
  render: mounted(
    () => `<div data-tk="field"><label>Search</label><span data-part="box">${SEARCH}<input data-tk="input" type="search" placeholder="Tiles"><button type="button" data-tk="button" data-look="soft">Find</button></span></div>
<div data-tk="field"><label>Address</label><span data-part="box"><span data-part="affix">https://</span><input data-tk="input" placeholder="example.com"></span></div>
<div data-tk="field"><label>Password</label><span data-part="box"><input data-tk="input" type="password" minlength="8" value="tilesandwalls" autocomplete="off"><button type="button" data-tk="button" data-look="plain" data-part="reveal">Show</button></span><p data-part="hint">At least 8 characters</p></div>`,
  ),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(view.getByRole('button', { name: 'Show' }));
    await expect(view.getByLabelText('Password')).toHaveAttribute('type', 'text');
    await userEvent.click(view.getByRole('button', { name: 'Show' }));
  },
};

export const Types: StoryObj = {
  name: 'Dates, times, numbers and colors',
  render: mounted(() =>
    [
      ['date', 'Date', '2026-12-24'],
      ['time', 'Time', '10:30'],
      ['number', 'Number', '12'],
      ['color', 'Color', '#3366cc'],
    ]
      .map(
        ([type, name, value]) =>
          `<div data-tk="field"><label>${name}</label><input data-tk="input" type="${type}" value="${value}"></div>`,
      )
      .join('\n'),
  ),
};

export const States: StoryObj = {
  render: () => `<div class="demo-narrow">
<div data-tk="field"><label for="st-1">Error</label><input id="st-1" data-tk="input" value="ann@" aria-invalid="true" aria-describedby="st-1e"><p id="st-1e" data-part="error">Enter the part after @</p></div>
<div data-tk="field"><label for="st-2">Read only</label><input id="st-2" data-tk="input" value="Kitchen" readonly></div>
<div data-tk="field"><label for="st-3">Disabled</label><input id="st-3" data-tk="input" value="Kitchen" disabled></div>
</div>`,
};
