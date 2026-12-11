import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import './trial.css';
import './checkbox.css';

interface Args {
  text: string;
  hint: string;
  scale: 's' | 'm' | 'l';
  checked: boolean;
  indeterminate: boolean;
  required: boolean;
  invalid: boolean;
  disabled: boolean;
}

const html = (a: Args) => {
  const attributes = [
    a.checked && 'checked',
    a.required && 'required',
    a.invalid && 'aria-invalid="true"',
    a.disabled && 'disabled',
  ].filter(Boolean);
  return `<label data-tk="choice"${a.scale === 'm' ? '' : ` data-scale="${a.scale}"`}>
  <input type="checkbox" data-tk="checkbox"${attributes.map((x) => ` ${x}`).join('')}>
  <span>${a.text}</span>${a.hint ? `\n  <span data-part="hint">${a.hint}</span>` : ''}
</label>`;
};

const meta: Meta<Args> = {
  title: 'Components/Checkbox',
  id: 'components-checkbox',
  tags: ['!autodocs'],
};

export default meta;

const text = (description: string) => ({
  control: 'text' as const,
  description,
  table: { category: 'Content', type: { summary: 'string' } },
});

export const Playground: StoryObj<Args> = {
  args: {
    text: 'Share this wall',
    hint: 'Anyone with the link can see it',
    scale: 'm',
    checked: false,
    indeterminate: false,
    required: false,
    invalid: false,
    disabled: false,
  },
  argTypes: {
    text: text('Label text. A click on it changes the box.'),
    hint: text('A second line. Screen readers read it as part of the name.'),
    scale: choice('Look', 'Height of the row: 36, 44 or 56 px. The box is 20, 24 or 28 px.', ['s', 'm', 'l'], 'm'),
    checked: flag('State', 'The native `checked`.', false),
    indeterminate: flag('State', 'A property that only JavaScript can set: `input.indeterminate = true`.', false),
    required: flag('State', 'The native `required`. Adds an asterisk to the text.', false),
    invalid: flag('State', '`aria-invalid`: a thick outline.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: (args) => {
    const element = document.createElement('div');
    element.innerHTML = html(args);
    element.querySelector('input')!.indeterminate = args.indeterminate;
    return element;
  },
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    if (args.disabled) return;
    const box = within(canvasElement).getByRole<HTMLInputElement>('checkbox');
    const before = box.checked;
    await userEvent.click(within(canvasElement).getByText(args.text));
    await expect(box.checked).toBe(!before);
    box.focus();
    await userEvent.keyboard(' ');
    await expect(box.checked).toBe(before);
  },
};

export const Group: StoryObj = {
  render: () => {
    const element = document.createElement('div');
    element.className = 'demo-narrow';
    element.innerHTML = `<fieldset data-tk="choices">
  <legend>Rooms on the plan</legend>
  <label data-tk="choice"><input type="checkbox" data-tk="checkbox" data-all><span>All rooms</span></label>
  <fieldset data-tk="choices" aria-label="Rooms">
    <label data-tk="choice"><input type="checkbox" data-tk="checkbox" name="room" value="kitchen" checked><span>Kitchen</span></label>
    <label data-tk="choice"><input type="checkbox" data-tk="checkbox" name="room" value="hall"><span>Hall</span></label>
    <label data-tk="choice"><input type="checkbox" data-tk="checkbox" name="room" value="bathroom"><span>Bathroom</span></label>
  </fieldset>
</fieldset>`;
    const all = element.querySelector<HTMLInputElement>('[data-all]')!;
    const rooms = [...element.querySelectorAll<HTMLInputElement>('[name="room"]')];
    const sync = () => {
      const on = rooms.filter((room) => room.checked).length;
      all.checked = on === rooms.length;
      all.indeterminate = on > 0 && on < rooms.length;
    };
    element.addEventListener('change', (e) => {
      if (e.target === all) for (const room of rooms) room.checked = all.checked;
      sync();
    });
    sync();
    return element;
  },
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    const all = view.getByRole<HTMLInputElement>('checkbox', { name: 'All rooms' });
    await expect(all.indeterminate).toBe(true);
    await userEvent.click(all);
    await expect(view.getByRole('checkbox', { name: 'Bathroom' })).toBeChecked();
    await userEvent.click(view.getByRole('checkbox', { name: 'Hall' }));
    await expect(all.indeterminate).toBe(true);
  },
};

export const Radio: StoryObj = {
  render: () => `<form class="demo-narrow"><fieldset data-tk="choices">
  <legend>Seam between tiles</legend>
  <label data-tk="choice"><input type="radio" data-tk="radio" name="seam" value="thin"><span>Thin</span><span data-part="hint">6 px</span></label>
  <label data-tk="choice"><input type="radio" data-tk="radio" name="seam" value="middle" checked><span>Middle</span><span data-part="hint">12 px</span></label>
  <label data-tk="choice"><input type="radio" data-tk="radio" name="seam" value="wide"><span>Wide</span><span data-part="hint">20 px</span></label>
</fieldset></form>`,
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    view.getByRole('radio', { name: /Middle/ }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(view.getByRole('radio', { name: /Wide/ })).toBeChecked();
    await userEvent.keyboard('{ArrowUp}');
    await expect(view.getByRole('radio', { name: /Middle/ })).toBeChecked();
  },
};

export const Sizes: StoryObj = {
  render: () =>
    `<div class="demo-row">${[
      ['s', '36 px'],
      ['m', '44 px'],
      ['l', '56 px'],
    ]
      .map(
        ([scale, name]) =>
          `<label data-tk="choice"${scale === 'm' ? '' : ` data-scale="${scale}"`}><input type="checkbox" data-tk="checkbox" checked><span>${name}</span></label>`,
      )
      .join('')}</div>`,
};

export const States: StoryObj = {
  render: () => {
    const element = document.createElement('div');
    element.className = 'check-states';
    element.innerHTML = [
      ['Off', ''],
      ['Checked', 'checked'],
      ['Mixed', 'data-mixed'],
      ['Error', 'aria-invalid="true"'],
      ['Required', 'required'],
      ['Disabled', 'disabled'],
      ['Disabled, checked', 'disabled checked'],
    ]
      .map(
        ([name, attributes]) =>
          `<label data-tk="choice"><input type="checkbox" data-tk="checkbox" ${attributes}><span>${name}</span></label>`,
      )
      .join('');
    element.querySelector<HTMLInputElement>('[data-mixed]')!.indeterminate = true;
    return element;
  },
};

export const Required: StoryObj = {
  render: () => {
    const element = document.createElement('form');
    element.className = 'demo-narrow';
    element.innerHTML = `<fieldset data-tk="choices">
  <legend>Who can edit</legend>
  <label data-tk="choice"><input type="radio" data-tk="radio" name="edit" value="me" required aria-describedby="edit-error"><span>Only me</span></label>
  <label data-tk="choice"><input type="radio" data-tk="radio" name="edit" value="all" required aria-describedby="edit-error"><span>Everyone with the link</span></label>
  <p id="edit-error" data-part="error">Choose who can edit</p>
</fieldset>
<div><button data-tk="button" data-tone="b">Save</button></div>`;
    element.addEventListener('submit', (e) => e.preventDefault());
    element.addEventListener('invalid', (e) => e.preventDefault(), true);
    return element;
  },
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(view.getByRole('button', { name: 'Save' }));
    await expect(view.getAllByRole<HTMLInputElement>('radio')[0]!.validity.valueMissing).toBe(true);
    await userEvent.click(view.getByRole('radio', { name: 'Only me' }));
    await expect(view.getByText('Choose who can edit')).not.toBeVisible();
    canvasElement.querySelector('form')!.reset();
  },
};
