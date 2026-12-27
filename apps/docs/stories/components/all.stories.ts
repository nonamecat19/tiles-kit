import type { Meta, StoryObj } from '@storybook/html-vite';
import { mount } from '@tiles-kit/components';
import { expect } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { h } from '../../src/ui/index.ts';
import { NAME_FIELD, PLUS, dialogHtml, openButton, unique } from '../../src/showcase/markup.ts';
import './all.css';
import './trial.css';

interface Sample {
  sample(): string;
  start(root: HTMLElement): () => void;
}

interface Args {
  place: 'a' | 'b' | 'c' | 'd' | 'page';
}

const start = (root: HTMLElement) => {
  const page = mount(root);
  return () => page.destroy();
};

const files = import.meta.glob<Sample>('./*.sample.ts', { eager: true });

const own: Record<string, Sample> = {
  button: {
    sample: () =>
      `<div class="demo-row"><button type="button" data-tk="button" data-tone="a">Tone a</button><button type="button" data-tk="button" data-tone="b">Tone b</button><button type="button" data-tk="button">Solid</button><button type="button" data-tk="button" data-look="line">Outline</button><button type="button" data-tk="button" data-tone="d" data-icon aria-label="Add">${PLUS}</button></div>`,
    start,
  },
  input: {
    sample: () =>
      '<div data-tk="field"><label>Email</label><input data-tk="input" type="email" placeholder="ann@example.com" autocomplete="off"><p data-part="hint">We send receipts here</p></div>',
    start,
  },
  dialog: {
    sample: () => {
      const id = unique('all');
      return openButton(id) + dialogHtml(id, { body: NAME_FIELD });
    },
    start,
  },
};

const ORDER: [name: string, title: string][] = [
  ['button', 'Button'],
  ['input', 'Input'],
  ['textarea', 'Textarea'],
  ['select', 'Select'],
  ['checkbox', 'Checkbox'],
  ['switch', 'Switch'],
  ['slider', 'Slider'],
  ['stepper', 'Stepper'],
  ['range', 'Range'],
  ['tags', 'Tags'],
  ['search', 'Search'],
  ['rating', 'Rating'],
  ['file', 'File'],
  ['segments', 'Segments'],
  ['dialog', 'Dialog'],
  ['sheet', 'Sheet'],
  ['menu', 'Menu'],
  ['popover', 'Popover'],
  ['disclosure', 'Disclosure'],
  ['tabs', 'Tabs'],
  ['tooltip', 'Tooltip'],
  ['notification', 'Notification'],
  ['progress', 'Progress'],
  ['list', 'List'],
  ['bars', 'Bar chart'],
  ['donut', 'Donut chart'],
  ['badge', 'Badge'],
  ['chip', 'Chip'],
  ['avatar', 'Avatar'],
  ['card', 'Card'],
  ['header', 'Header'],
  ['stat', 'Stat'],
  ['loading', 'Loading'],
  ['notice', 'Notice'],
];

const meta: Meta<Args> = {
  title: 'Components/All components',
  id: 'components-all',
  tags: ['!autodocs'],
  args: { place: 'c' },
  argTypes: {
    place: choice('Place', 'Tile tone behind the components, or the page itself.', ['a', 'b', 'c', 'd', 'page']),
  },
};

export default meta;

export const All: StoryObj<Args> = {
  name: 'All components',
  render: live<Args>((args) => {
    const sheet = h('div', { class: 'sheet' });
    const element = h('div', { class: 'all' }, sheet);
    const cards = ORDER.map(([name, title]) => {
      const { sample, start } = own[name] ?? files[`./${name}.sample.ts`]!;
      const body = h('div', {});
      body.innerHTML = sample();
      sheet.append(h('section', { class: 'card', 'aria-label': title }, h('h2', {}, title), body));
      return { body, start };
    });
    const place = (value: Args['place']) => {
      element.dataset['place'] = value;
      for (const { body } of cards) {
        if (value === 'page') delete body.dataset['tone'];
        else body.dataset['tone'] = value;
      }
    };
    place(args.place);
    let stops: (() => void)[] = [];
    const frame = requestAnimationFrame(() => {
      stops = cards.map(({ body, start }) => start(body));
    });
    return {
      element,
      update: (changed) => void (changed.place && place(changed.place)),
      destroy() {
        cancelAnimationFrame(frame);
        stops.forEach((stop) => stop());
      },
    };
  }),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.card')).toHaveLength(ORDER.length);
  },
};
