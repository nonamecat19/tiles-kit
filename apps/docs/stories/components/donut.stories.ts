import type { Meta, StoryObj } from '@storybook/html-vite';
import { donut } from '@tiles-kit/components';
import type { Donut, DonutItem, DonutOptions } from '@tiles-kit/components';
import { wall } from '@tiles-kit/core';
import type { Wall } from '@tiles-kit/core';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag, object } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { SPENDING, sample } from './donut.sample.ts';
import './donut.css';
import './trial.css';

interface Args {
  data: DonutItem[];
  look: 'ring' | 'pie';
  center: boolean;
  legend: boolean;
  currency: boolean;
}

const MONEY = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const;
const CENTER = { value: '$2,710', label: 'in May' };

const optionsOf = (a: Args): DonutOptions => ({
  data: a.data,
  look: a.look,
  center: a.center ? CENTER : null,
  legend: a.legend,
  format: a.currency ? MONEY : undefined,
});

const code = (a: Args) => {
  const lines = [
    `data: [\n${a.data.map((d) => `    { label: '${d.label}', value: ${d.value}${d.tone ? `, tone: '${d.tone}'` : ''} },`).join('\n')}\n  ]`,
    a.look === 'pie' && "look: 'pie'",
    a.center && a.look === 'ring' && "center: { value: '$2,710', label: 'in May' }",
    !a.legend && 'legend: false',
    a.currency && "format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }",
  ].filter(Boolean);
  return `<figure data-tk="donut" id="spending">
  <figcaption>Spending in May</figcaption>
</figure>

<script type="module">
import { donut } from 'tiles-kit/components';

donut('#spending', {
  ${lines.join(',\n  ')},
});
</script>`;
};

const meta: Meta<Args> = {
  title: 'Components/Donut chart',
  id: 'components-donut',
  tags: ['!autodocs'],
};

export default meta;

const FIGURE = (caption: string, extra = '') =>
  `<figure data-tk="donut"${extra}><figcaption>${caption}</figcaption></figure>`;

const charts = (...all: [caption: string, options: DonutOptions, extra?: string][]) =>
  live(() => {
    const element = document.createElement('div');
    element.className = 'demo-donut';
    element.innerHTML = all.map(([caption, , extra]) => FIGURE(caption, extra)).join('');
    let made: Donut[] = [];
    const frame = requestAnimationFrame(() => {
      made = [...element.querySelectorAll<HTMLElement>('figure')].map((el, i) => donut(el, all[i]![1]));
    });
    return {
      element,
      update: () => undefined,
      destroy() {
        cancelAnimationFrame(frame);
        for (const one of made) one.destroy();
      },
    };
  });

export const Playground: StoryObj<Args> = {
  args: { data: SPENDING, look: 'ring', center: true, legend: true, currency: true },
  argTypes: {
    data: object(
      'Data',
      'Parts of one whole. A missing value is `null`.',
      '{ label: string; value: number | null; tone?: Tone }[]',
    ),
    look: choice('Look', 'A ring or a full pie.', ['ring', 'pie'], 'ring'),
    center: flag('Look', 'Text in the middle of the ring.', false),
    legend: flag('Look', 'The list with names, values and percents.', true),
    currency: flag('Numbers', 'Values as money.', false),
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.className = 'demo-donut';
    element.innerHTML = FIGURE('Spending in May');
    let api: Donut | undefined;
    const frame = requestAnimationFrame(() => {
      api = donut(element.querySelector<HTMLElement>('figure')!, optionsOf(args));
    });
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && api?.set(optionsOf(all))),
      destroy() {
        cancelAnimationFrame(frame);
        api?.destroy();
      },
    };
  }),
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => code(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    if (args.data !== SPENDING || !args.currency) return;
    const list = await within(canvasElement).findByRole('list', { name: 'Spending in May' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(6);
    await expect(within(list).getByRole('listitem', { name: 'Rent: $1,200, 44%' })).toBeVisible();
  },
};

export const Pie: StoryObj = {
  render: charts(['Spending in May', { data: SPENDING.slice(0, 4), look: 'pie' }]),
};

export const Tones: StoryObj = {
  render: charts([
    'Tiles on the wall',
    {
      data: [
        { label: 'Dark', value: 8, tone: 'a' },
        { label: 'Accent', value: 5, tone: 'b' },
        { label: 'Light', value: 4, tone: 'c' },
        { label: 'Quiet', value: 3, tone: 'd' },
      ],
    },
  ]),
};

export const Values: StoryObj = {
  render: charts(
    [
      'Balance',
      {
        data: [
          { label: 'Cash', value: 900 },
          { label: 'Cards', value: 4 },
          { label: 'Shares', value: 0 },
          { label: 'Loan', value: -300 },
          { label: 'Pension', value: null },
        ],
      },
    ],
    ['Next month', { data: [], empty: 'No spending yet' }, ' data-scale="s"'],
  ),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await expect(await view.findByRole('listitem', { name: 'Cards: 4, <1%' })).toBeVisible();
    await expect(view.getByRole('listitem', { name: 'Pension: No data' })).toBeVisible();
    await expect(view.getByText('No spending yet')).toBeVisible();
  },
};

export const Select: StoryObj = {
  render: live(() => {
    const element = document.createElement('div');
    element.className = 'demo-donut';
    element.innerHTML = `${FIGURE('Pick a part')}<output aria-live="polite">No part picked</output>`;
    const output = element.querySelector('output')!;
    let api: Donut | undefined;
    const frame = requestAnimationFrame(() => {
      api = donut<DonutItem>(element.querySelector<HTMLElement>('figure')!, {
        data: SPENDING,
        selected: null,
        onSelect(item, index) {
          api?.set({ selected: index, center: { value: String(item.value), label: item.label } });
          output.textContent = `${item.label}: ${item.value} dollars`;
        },
      });
    });
    return {
      element,
      update: () => undefined,
      destroy() {
        cancelAnimationFrame(frame);
        api?.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(await view.findByRole('button', { name: 'Food: 640, 24%' }));
    await expect(view.getByText('Food: 640 dollars')).toBeVisible();
    await expect(view.getByRole('button', { pressed: true })).toHaveAccessibleName('Food: 640, 24%');
  },
};

export const InTiles: StoryObj = {
  render: live(() => {
    const element = document.createElement('div');
    element.innerHTML = `<div data-wall class="demo-tiles">${[
      ['a', 5, 3],
      ['c', 3, 3],
      ['b', 3, 2],
      ['d', 5, 2],
    ]
      .map(
        ([tone, w, h], i) =>
          `<div data-tile="t${i}" data-w="${w}" data-h="${h}" data-tone="${tone}"><div data-in>${FIGURE(`Spending, tone ${tone}`)}</div></div>`,
      )
      .join('')}</div>`;
    let built: Wall | undefined;
    let made: Donut[] = [];
    const frame = requestAnimationFrame(() => {
      built = wall(element.querySelector<HTMLElement>('[data-wall]')!);
      made = [...element.querySelectorAll<HTMLElement>('figure')].map((el, i) =>
        donut<DonutItem>(el, { data: i === 3 ? SPENDING.slice(0, 3) : SPENDING }),
      );
    });
    return {
      element,
      update: () => undefined,
      destroy() {
        cancelAnimationFrame(frame);
        for (const one of [...made, built]) one?.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-live]')).toHaveLength(4));
  },
};

export const Markup: StoryObj = {
  name: 'Without JavaScript',
  render: () => `<div class="demo-donut">${sample()}</div>`,
  parameters: {
    docs: { source: { code: sample().replace(/polygon\([^)]*\)/g, 'polygon(…)'), language: 'html' } },
  },
};
