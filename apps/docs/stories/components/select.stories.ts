import type { Meta, StoryObj } from '@storybook/html-vite';
import { wall } from '@tiles-kit/core';
import type { Wall } from '@tiles-kit/core';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { live } from '../../src/lab/index.ts';
import './trial.css';
import './select.css';

interface Args {
  label: string;
  placeholder: string;
  hint: string;
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
  groups: boolean;
  required: boolean;
  invalid: boolean;
  disabled: boolean;
}

const html = (a: Args) => {
  const attributes = [
    a.tone !== 'none' && `data-tone="${a.tone}"`,
    a.scale !== 'm' && `data-scale="${a.scale}"`,
    a.required && 'required',
    a.invalid && 'aria-invalid="true"',
    (a.hint || a.invalid) &&
      `aria-describedby="${[a.hint && 'room-hint', a.invalid && 'room-error'].filter(Boolean).join(' ')}"`,
    a.disabled && 'disabled',
  ].filter(Boolean);
  const inside = ['Kitchen', 'Hall', 'Bathroom'].map((x) => `<option>${x}</option>`);
  const outside = ['Garden', 'Porch'].map((x) => `<option>${x}</option>`);
  const options = a.groups
    ? [
        `<optgroup label="Inside">\n      ${inside.join('\n      ')}\n    </optgroup>`,
        `<optgroup label="Outside">\n      ${outside.join('\n      ')}\n    </optgroup>`,
      ]
    : [...inside, ...outside];
  return `<div data-tk="field">
  <label for="room">${a.label}</label>
  <select data-tk="select" id="room" name="room"${attributes.map((x) => ` ${x}`).join('')}>
    ${[a.placeholder && `<option value="">${a.placeholder}</option>`, ...options].filter(Boolean).join('\n    ')}
  </select>${a.hint ? `\n  <p data-part="hint" id="room-hint">${a.hint}</p>` : ''}${a.invalid ? '\n  <p data-part="error" id="room-error">Choose a room</p>' : ''}
</div>`;
};

const meta: Meta<Args> = {
  title: 'Components/Select',
  id: 'components-select',
  tags: ['!autodocs'],
};

export default meta;

const text = (description: string) => ({
  control: 'text' as const,
  description,
  table: { category: 'Content', type: { summary: 'string' } },
});
const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

export const Playground: StoryObj<Args> = {
  args: {
    label: 'Room',
    placeholder: 'Choose a room',
    hint: 'The wall hangs here',
    tone: 'none',
    scale: 'm',
    groups: true,
    required: false,
    invalid: false,
    disabled: false,
  },
  argTypes: {
    label: text('Label text. It is always visible.'),
    placeholder: text('Text of a first option with an empty value.'),
    hint: text('Help under the select.'),
    groups: flag('Content', 'Options in `<optgroup>`.', false),
    tone: choice(
      'Look',
      'Paints the select and its list like a tile of this tone. Without it the select looks like an input.',
      ['none', 'a', 'b', 'c', 'd'],
      'none',
    ),
    scale: choice('Look', 'Height of the select and of each option: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    required: flag('State', 'The native `required`. An option with an empty value does not count.', false),
    invalid: flag('State', '`aria-invalid` with an error text.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: (args) => `<div class="demo-narrow">${html(args)}</div>`,
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    if (args.disabled) return;
    const room = within(canvasElement).getByRole<HTMLSelectElement>('combobox', { name: args.label });
    await userEvent.selectOptions(room, 'Garden');
    await expect(room).toHaveValue('Garden');
    room.selectedIndex = 0;
  },
};

export const Rich: StoryObj = {
  render: () => `<div class="demo-narrow"><div data-tk="field">
  <label for="layout">Layout</label>
  <select data-tk="select" id="layout">
    <button><selectedcontent></selectedcontent></button>
    <option value="dense">${icon('<path d="M4 4h7v7H4zM13 4h7v16h-7zM4 13h7v7H4z"></path>')}<span>Dense <small data-part="note">Fills every gap</small></span></option>
    <option value="columns">${icon('<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 4h4v16h-4z"></path>')}<span>Columns <small data-part="note">Like a page of photos</small></span></option>
    <option value="rows">${icon('<path d="M4 4h16v4H4zM4 10h16v4H4zM4 16h16v4H4z"></path>')}<span>Rows <small data-part="note">Reads from left to right</small></span></option>
  </select>
</div></div>`,
  play: async ({ canvasElement }) => {
    const layout = within(canvasElement).getByRole<HTMLSelectElement>('combobox', { name: 'Layout' });
    await userEvent.selectOptions(layout, 'rows');
    await expect(layout).toHaveValue('rows');
    layout.value = 'dense';
  },
};

export const Tones: StoryObj = {
  render: () =>
    `<div class="demo-narrow">${['a', 'b', 'c', 'd'].map((t) => `<select data-tk="select" data-tone="${t}" aria-label="Room, tone ${t}"><option>Tone ${t}</option><option>Kitchen</option><option>Hall</option></select>`).join('\n')}</div>`,
};

export const Box: StoryObj = {
  name: 'In a box',
  render: () => `<div class="demo-narrow">
<div data-tk="field"><label for="where">Place</label><span data-part="box">${icon('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle>')}<select data-tk="select" id="where"><option>Kitchen</option><option>Hall</option><option>Garden</option></select></span></div>
<div data-tk="field"><label for="width">Width</label><span data-part="box"><input data-tk="input" id="width" type="number" value="120" min="1"><select data-tk="select" aria-label="Unit"><option>cm</option><option>m</option><option>in</option></select></span></div>
</div>`,
};

export const States: StoryObj = {
  render: () => `<div class="demo-narrow">
<div data-tk="field"><label for="se-1">Error</label><select data-tk="select" id="se-1" aria-invalid="true" aria-describedby="se-1e"><option value="">Choose a room</option><option>Kitchen</option></select><p id="se-1e" data-part="error">Choose a room</p></div>
<div data-tk="field"><label for="se-2">Disabled</label><select data-tk="select" id="se-2" disabled><option>Kitchen</option></select></div>
<div data-tk="field"><label for="se-3">Disabled option</label><select data-tk="select" id="se-3"><option>Kitchen</option><option disabled>Attic</option><option>Hall</option></select></div>
</div>`,
};

export const LongList: StoryObj = {
  name: 'Long list',
  render: () =>
    `<div class="demo-narrow"><div data-tk="field"><label for="hour">Time</label><select data-tk="select" id="hour">${Array.from({ length: 48 }, (_, i) => `<option${i === 18 ? ' selected' : ''}>${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}</option>`).join('')}</select></div></div>`,
};

export const Multiple: StoryObj = {
  render: () =>
    `<div class="demo-narrow"><div data-tk="field"><label for="many">Rooms</label><select data-tk="select" id="many" multiple size="5"><option selected>Kitchen</option><option>Hall</option><option selected>Garden</option><option>Porch</option><option disabled>Attic</option></select></div></div>`,
};

export const InTiles: StoryObj = {
  name: 'In tiles',
  render: live(() => {
    const element = document.createElement('div');
    element.innerHTML = `<div data-wall>${['a', 'b', 'c', 'd']
      .map(
        (tone) =>
          `<div data-tile="s${tone}" data-size="2x1" data-tone="${tone}"><div data-in class="select-room"><div data-tk="field"><label for="in-${tone}">Tone ${tone}</label><select data-tk="select" id="in-${tone}"><option>Kitchen</option><option>Hall</option><option>Garden</option></select></div></div></div>`,
      )
      .join('')}</div>`;
    let one: Wall | undefined;
    const frame = requestAnimationFrame(() => {
      one = wall(element.querySelector<HTMLElement>('[data-wall]')!, { breaks: { 0: 2, 700: 4 } });
    });
    return {
      element,
      update: () => undefined,
      destroy() {
        cancelAnimationFrame(frame);
        one?.destroy();
      },
    };
  }),
};
