import type { Meta, StoryObj } from '@storybook/html-vite';
import { slider } from '@tiles-kit/components';
import type { Slider } from '@tiles-kit/components';
import { wall } from '@tiles-kit/core';
import type { Wall } from '@tiles-kit/core';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import { live } from '../../src/lab/index.ts';
import './trial.css';

interface Args {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  hint: string;
  scale: 's' | 'm' | 'l';
  marks: boolean;
  disabled: boolean;
}

const html = (a: Args) => {
  const middle = (a.min + a.max) / 2;
  return `<div data-tk="field">
  <label for="volume">${a.label}</label>
  <output data-part="value" for="volume">${a.value} %</output>
  <input data-tk="slider" id="volume" type="range" min="${a.min}" max="${a.max}" step="${a.step}" value="${a.value}"${a.scale === 'm' ? '' : ` data-scale="${a.scale}"`}${a.marks ? ' list="volume-marks"' : ''}${a.disabled ? ' disabled' : ''}>${
    a.marks
      ? `\n  <datalist id="volume-marks">\n    <option value="${a.min}">${a.min}</option>\n    <option value="${middle}">${middle}</option>\n    <option value="${a.max}">${a.max}</option>\n  </datalist>`
      : ''
  }${a.hint ? `\n  <p data-part="hint">${a.hint}</p>` : ''}
</div>`;
};

const meta: Meta<Args> = {
  title: 'Components/Slider',
  id: 'components-slider',
  tags: ['!autodocs'],
};

export default meta;

const text = (description: string) => ({
  control: 'text' as const,
  description,
  table: { category: 'Content', type: { summary: 'string' } },
});
const percent = (value: number) => `${value} %`;

const mounted = <A extends object>(markup: (args: A) => string, format?: (value: number) => string) =>
  live<A>((args) => {
    const element = document.createElement('div');
    element.className = 'demo-narrow';
    let sliders: Slider[] = [];
    const paint = (now: A) => {
      sliders.forEach((s) => s.destroy());
      element.innerHTML = markup(now);
      sliders = [...element.querySelectorAll<HTMLInputElement>('[data-tk="slider"]:not([data-still])')].map((el) =>
        slider(el, format ? { format } : {}),
      );
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => sliders.forEach((s) => s.destroy()),
    };
  });

export const Playground: StoryObj<Args> = {
  args: { label: 'Volume', min: 0, max: 100, step: 1, value: 64, hint: '', scale: 'm', marks: false, disabled: false },
  argTypes: {
    label: text('Label text. It is always visible.'),
    hint: text('Help under the slider.'),
    min: range('Value', 'The native `min`.', [0, 50, 5], 0),
    max: range('Value', 'The native `max`.', [60, 200, 10], 100),
    step: range('Value', 'The native `step`.', [1, 25, 1], 1),
    value: range('Value', 'The starting value.', [0, 200, 1]),
    scale: choice(
      'Look',
      'Scales the track and the thumb. The height is at least 36, 44 or 56 px.',
      ['s', 'm', 'l'],
      'm',
    ),
    marks: flag('Look', 'Marks from a `<datalist>` right after the slider.', false),
    disabled: flag('State', 'The native `disabled`.', false),
  },
  render: mounted(html, percent),
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    if (args.disabled) return;
    const input = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: args.label });
    const output = canvasElement.querySelector('output')!;
    const first = input.value;
    input.value = String(args.min);
    await expect(output).toHaveTextContent(percent(args.min));
    await expect(input).toHaveAttribute('aria-valuetext', percent(args.min));
    input.stepUp();
    await expect(output).toHaveTextContent(percent(input.valueAsNumber));
    input.value = first;
  },
};

export const Marks: StoryObj = {
  render: mounted(
    () => `<div data-tk="field"><label for="light">Light</label><output data-part="value" for="light">50</output><input data-tk="slider" id="light" type="range" step="5" value="50" list="light-marks"><datalist id="light-marks"><option value="0">Off</option><option value="25">Night</option><option value="50">Evening</option><option value="100">Day</option></datalist></div>
<div data-tk="field"><label for="rating">Rating</label><output data-part="value" for="rating">3</output><input data-tk="slider" id="rating" type="range" min="1" max="5" value="3" list="rating-marks"><datalist id="rating-marks"><option value="1"></option><option value="2"></option><option value="3"></option><option value="4"></option><option value="5"></option></datalist></div>`,
  ),
  play: async ({ canvasElement }) => {
    const marks = [...canvasElement.querySelectorAll<HTMLElement>('#light-marks option')]
      .map((o) => o.getBoundingClientRect())
      .map((b) => b.left + b.width / 2);
    await expect(Math.abs((marks[1]! - marks[0]!) * 4 - (marks[3]! - marks[0]!))).toBeLessThan(2);
  },
};

export const Sizes: StoryObj = {
  render: mounted(() =>
    [
      ['s', 'Small'],
      ['m', 'Medium'],
      ['l', 'Large'],
    ]
      .map(
        ([scale, name]) =>
          `<div data-tk="field"><label for="size-${scale}">${name}</label><output data-part="value" for="size-${scale}">40</output><input data-tk="slider" id="size-${scale}" type="range" value="40"${scale === 'm' ? '' : ` data-scale="${scale}"`}></div>`,
      )
      .join('\n'),
  ),
};

export const States: StoryObj = {
  render: mounted(
    () => `<div data-tk="field"><label for="st-low">Lowest value</label><output data-part="value" for="st-low">0</output><input data-tk="slider" id="st-low" type="range" value="0"></div>
<div data-tk="field"><label for="st-high">Highest value</label><output data-part="value" for="st-high">100</output><input data-tk="slider" id="st-high" type="range" value="100"></div>
<div data-tk="field"><label for="st-off">Disabled</label><output data-part="value" for="st-off">30</output><input data-tk="slider" id="st-off" type="range" value="30" disabled></div>
<div data-tk="field"><label for="st-still">Without JavaScript</label><input data-tk="slider" data-still id="st-still" type="range" value="30"></div>`,
  ),
};

export const FormReset: StoryObj = {
  name: 'Form reset',
  render: mounted(
    () => `<form class="demo-narrow"><div data-tk="field"><label for="heat">Heating</label><output data-part="value" for="heat">21 °C</output><input data-tk="slider" id="heat" name="heat" type="range" min="16" max="26" step="0.5" value="21"></div>
<div class="demo-row"><button type="reset" data-tk="button" data-look="line">Reset</button></div></form>`,
    (value) => `${value} °C`,
  ),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    const input = view.getByRole<HTMLInputElement>('slider', { name: 'Heating' });
    input.value = '26';
    await expect(input).toHaveAttribute('aria-valuetext', '26 °C');
    await userEvent.click(view.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent('21 °C'));
  },
};

export const InTiles: StoryObj = {
  name: 'In tiles',
  render: live(() => {
    const element = document.createElement('div');
    element.innerHTML = `<div data-wall>${['a', 'b', 'c', 'd']
      .map(
        (tone, i) =>
          `<div data-tile="t${tone}" data-size="2x1" data-tone="${tone}"><div data-in><div data-tk="field"><label for="tile-${tone}">Tone ${tone}</label><output data-part="value" for="tile-${tone}">${35 + i * 15}</output><input data-tk="slider" id="tile-${tone}" type="range" value="${35 + i * 15}"></div></div></div>`,
      )
      .join('')}</div>`;
    const sliders = [...element.querySelectorAll<HTMLInputElement>('[data-tk="slider"]')].map((el) => slider(el));
    let one: Wall | undefined;
    const frame = requestAnimationFrame(() => {
      one = wall(element.querySelector<HTMLElement>('[data-wall]')!, { breaks: { 0: 2, 700: 4 } });
    });
    return {
      element,
      update: () => undefined,
      destroy() {
        cancelAnimationFrame(frame);
        for (const each of [...sliders, one]) each?.destroy();
      },
    };
  }),
};
