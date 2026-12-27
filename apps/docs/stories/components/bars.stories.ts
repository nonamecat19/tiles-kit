import type { Meta, StoryObj } from '@storybook/html-vite';
import { bars } from '@tiles-kit/components';
import type { Bars, BarsItem, BarsOptions } from '@tiles-kit/components';
import { wall } from '@tiles-kit/core';
import type { Wall } from '@tiles-kit/core';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag, object } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { WEEK, sample } from './bars.sample.ts';
import './bars.css';
import './trial.css';

interface Args {
  data: { label: string; value: number | null }[];
  look: 'columns' | 'rows';
  labels: 'key' | 'all' | 'none';
  highlight: 'none' | 'last' | 'max';
  short: boolean;
  grid: boolean;
  goal: boolean;
}

const optionsOf = (a: Args): BarsOptions => ({
  data: a.data,
  look: a.look,
  labels: a.labels,
  highlight: a.highlight === 'none' ? null : a.highlight,
  grid: a.grid,
  mark: a.goal ? { label: 'Goal', value: 8000 } : null,
  short: a.short ? { notation: 'compact' } : null,
});

const code = (a: Args) => {
  const lines = [
    `data: [\n${a.data.map((d) => `    { label: '${d.label}', value: ${d.value} },`).join('\n')}\n  ]`,
    a.look === 'rows' && "look: 'rows'",
    a.labels !== 'key' && `labels: '${a.labels}'`,
    a.highlight !== 'none' && `highlight: '${a.highlight}'`,
    a.short && "short: { notation: 'compact' }",
    a.grid && 'grid: true',
    a.goal && "mark: { label: 'Goal', value: 8000 }",
  ].filter(Boolean);
  return `<figure data-tk="bars" id="steps">
  <figcaption>Steps this week</figcaption>
</figure>

<script type="module">
import { bars } from 'tiles-kit/components';

bars('#steps', {
  ${lines.join(',\n  ')},
});
</script>`;
};

const meta: Meta<Args> = {
  title: 'Components/Bar chart',
  id: 'components-bars',
  tags: ['!autodocs'],
};

export default meta;

const FIGURE = (caption: string, extra = '') =>
  `<figure data-tk="bars"${extra}><figcaption>${caption}</figcaption></figure>`;

const chart = (caption: string, options: BarsOptions) =>
  live(() => {
    const element = document.createElement('div');
    element.className = 'demo-bars';
    element.innerHTML = FIGURE(caption);
    let api: Bars | undefined;
    const frame = requestAnimationFrame(() => {
      api = bars(element.querySelector<HTMLElement>('figure')!, options);
    });
    return {
      element,
      update: () => undefined,
      destroy() {
        cancelAnimationFrame(frame);
        api?.destroy();
      },
    };
  });

export const Playground: StoryObj<Args> = {
  args: { data: WEEK, look: 'columns', labels: 'key', highlight: 'last', short: false, grid: false, goal: false },
  argTypes: {
    data: object('Data', 'One series. A missing value is `null`.', '{ label: string; value: number | null }[]'),
    look: choice('Look', 'Vertical columns or horizontal rows.', ['columns', 'rows'], 'columns'),
    labels: choice(
      'Look',
      'Which values are printed: the largest and the accent one, all, or none.',
      ['key', 'all', 'none'],
      'key',
    ),
    highlight: choice('Look', 'The one accent bar. In code also an index.', ['none', 'last', 'max'], 'none'),
    short: flag('Numbers', 'Printed values are compact, the exact one shows on hover and focus.', false),
    grid: flag('Axis', 'Grid lines with round numbers.', false),
    goal: flag('Axis', 'A reference line with a name and a number.', false),
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.className = 'demo-bars';
    element.innerHTML = FIGURE('Steps this week');
    let api: Bars | undefined;
    const frame = requestAnimationFrame(() => {
      api = bars(element.querySelector<HTMLElement>('figure')!, optionsOf(args));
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
    if (args.data !== WEEK || args.look !== 'columns') return;
    const list = await within(canvasElement).findByRole('list', { name: 'Steps this week' });
    await expect(within(list).getAllByRole('listitem').length).toBeGreaterThanOrEqual(7);
    const first = within(list).getByRole('listitem', { name: 'Mon: 6,200' });
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement).toHaveAttribute('aria-label', 'Tue: 8,100');
    (document.activeElement as HTMLElement).blur();
  },
};

export const Rows: StoryObj = {
  render: chart('Time in each room, minutes', {
    look: 'rows',
    highlight: 'max',
    data: [
      { label: 'Living room with the big window', value: 212 },
      { label: 'Kitchen', value: 148 },
      { label: 'Hall', value: 31 },
      { label: 'Balcony', value: null },
    ],
  }),
};

export const Values: StoryObj = {
  render: chart('Balance by month', {
    data: [
      { label: 'Jan', value: 1240 },
      { label: 'Feb', value: -830 },
      { label: 'Mar', value: 0 },
      { label: 'Apr', value: null },
      { label: 'May', value: 2475 },
    ],
    labels: 'all',
    grid: true,
    format: { style: 'currency', currency: 'USD' },
    short: { style: 'currency', currency: 'USD', notation: 'compact' },
    mark: { label: 'Plan', value: 2000 },
  }),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await expect(await view.findByRole('listitem', { name: 'Feb: -$830.00' })).toBeVisible();
    await expect(view.getByRole('listitem', { name: 'Apr: No data' })).toBeVisible();
  },
};

export const Select: StoryObj = {
  render: live(() => {
    const element = document.createElement('div');
    element.className = 'demo-bars';
    element.innerHTML = `${FIGURE('Pick a day')}<output aria-live="polite">No day picked</output>`;
    const output = element.querySelector('output')!;
    let api: Bars | undefined;
    const frame = requestAnimationFrame(() => {
      api = bars<BarsItem>(element.querySelector<HTMLElement>('figure')!, {
        data: WEEK,
        onSelect(item, index) {
          api?.set({ highlight: index });
          output.textContent = `${item.label}: ${item.value} steps`;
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
    await userEvent.click(await view.findByRole('button', { name: 'Wed: 4,300' }));
    await expect(view.getByText('Wed: 4300 steps')).toBeVisible();
  },
};

export const InTiles: StoryObj = {
  render: live(() => {
    const element = document.createElement('div');
    element.innerHTML = `<div data-wall class="demo-tiles">${[
      ['a', 4, 3],
      ['c', 4, 3],
      ['b', 2, 2],
      ['d', 6, 2],
    ]
      .map(
        ([tone, w, h], i) =>
          `<div data-tile="t${i}" data-w="${w}" data-h="${h}" data-tone="${tone}"><div data-in>${FIGURE(`Steps, tone ${tone}`)}</div></div>`,
      )
      .join('')}</div>`;
    let built: Wall | undefined;
    let charts: Bars[] = [];
    const frame = requestAnimationFrame(() => {
      built = wall(element.querySelector<HTMLElement>('[data-wall]')!);
      charts = [...element.querySelectorAll<HTMLElement>('figure')].map((el, i) =>
        bars<BarsItem>(el, { data: i === 2 ? WEEK.slice(4) : WEEK, highlight: 'last' }),
      );
    });
    return {
      element,
      update: () => undefined,
      destroy() {
        cancelAnimationFrame(frame);
        for (const one of [...charts, built]) one?.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-live]')).toHaveLength(4));
  },
};

export const Markup: StoryObj = {
  name: 'Without JavaScript',
  render: () => `<div class="demo-bars">${sample()}</div>`,
  parameters: { docs: { source: { code: sample(), language: 'html' } } },
};
