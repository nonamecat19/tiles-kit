import type { Meta, StoryObj } from '@storybook/html-vite';
import { progress } from '@tiles-kit/components';
import type { Progress } from '@tiles-kit/components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { unique } from '../../src/showcase/markup.ts';
import './progress.css';
import './trial.css';

interface Args {
  label: string;
  value: number;
  waiting: boolean;
  scale: 's' | 'm' | 'l';
  shape: 'line' | 'ring';
}

const scaled = (scale: string) => (scale === 'm' ? '' : ` data-scale="${scale}"`);
const html = (a: Args, id = 'upload') =>
  a.shape === 'line'
    ? `<div data-tk="measure">
  <label for="${id}">${a.label}</label>
  <span data-part="value">${a.waiting ? 'Waiting' : `${a.value}%`}</span>
  <progress id="${id}" data-tk="progress"${scaled(a.scale)} max="100"${a.waiting ? '' : ` value="${a.value}"`}></progress>
</div>`
    : `<div data-tk="ring"${scaled(a.scale)} role="progressbar" aria-label="${a.label}" aria-valuemin="0" aria-valuemax="100"${a.waiting ? '' : ` aria-valuenow="${a.value}" style="--tk-progress:${a.value / 100}"`}>
  <span data-part="value">${a.waiting ? '' : `${a.value}%`}</span>
</div>`;

const meta: Meta<Args> = {
  title: 'Components/Progress',
  id: 'components-progress',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { label: 'Upload', value: 64, waiting: false, scale: 'm', shape: 'line' },
  argTypes: {
    label: {
      control: 'text',
      description: 'What is running. Always needed.',
      table: { category: 'Content', type: { summary: 'string' } },
    },
    value: range('Content', 'How much is done.', [0, 100, 1], 64, '%'),
    waiting: flag('Content', 'The end is not known: no `value`.', false),
    shape: choice('Look', 'A native `<progress>` or a ring with `role="progressbar"`.', ['line', 'ring'], 'line'),
    scale: choice('Look', 'Line height 8, 14 or 24 px. Ring size 56, 88 or 148 px.', ['s', 'm', 'l'], 'm'),
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.className = 'demo-progress';
    const id = unique('upload');
    let api: Progress | undefined;
    const paint = (now: Args) => {
      api?.destroy();
      element.innerHTML = html(now, id);
      api = progress(element.querySelector<HTMLElement>('[data-tk="progress"],[data-tk="ring"]')!, {
        waiting: now.shape === 'line' ? 'Waiting' : '',
      });
    };
    paint(args);
    return {
      element,
      update(changed, all) {
        const keys = Object.keys(changed);
        if (keys.some((key) => key !== 'value' && key !== 'waiting')) paint(all);
        else if (keys.length) api?.set({ value: all.waiting ? null : all.value });
      },
      destroy: () => api?.destroy(),
    };
  }),
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    const bar = within(canvasElement).getByRole('progressbar', { name: args.label });
    if (!args.waiting && args.shape === 'line') await expect(bar).toHaveAttribute('value', String(args.value));
  },
};

export const Live: StoryObj = {
  render: () => {
    const id = unique('live');
    const element = document.createElement('div');
    element.className = 'demo-progress';
    element.innerHTML = `<div data-tk="measure"><label for="${id}">Copy files</label><span data-part="value">10 of 40 files</span><progress id="${id}" data-tk="progress" max="40" value="10"></progress></div>
<div class="demo-row"><button type="button" data-tk="button">Copy 10 more</button><button type="button" data-tk="button" data-look="line">Start over</button></div>`;
    const bar = progress(element.querySelector('progress')!, { format: (value, max) => `${value} of ${max} files` });
    const [more, again] = element.querySelectorAll('button');
    more!.addEventListener('click', () => bar.set({ value: (bar.value ?? 0) + 10 }));
    again!.addEventListener('click', () => bar.set({ value: 0 }));
    return element;
  },
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(view.getByRole('button', { name: 'Copy 10 more' }));
    await waitFor(() => expect(view.getByText('20 of 40 files')).toBeVisible());
    await expect(view.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '20 of 40 files');
  },
};

export const Scales: StoryObj = {
  render: () =>
    `<div class="demo-progress">${[
      ['s', '8 px'],
      ['m', '14 px'],
      ['l', '24 px'],
    ]
      .map(([scale, name], i) => {
        const id = unique('scale');
        return `<div data-tk="measure"><label for="${id}">${name}</label><span data-part="value">${[30, 55, 80][i]}%</span><progress id="${id}" data-tk="progress"${scaled(scale!)} max="100" value="${[30, 55, 80][i]}"></progress></div>`;
      })
      .join('')}</div>`,
};

export const Waiting: StoryObj = {
  render: () => {
    const id = unique('waiting');
    return `<div class="demo-progress"><div data-tk="measure"><label for="${id}">Looking for devices</label><progress id="${id}" data-tk="progress"></progress><p data-part="hint">This takes up to a minute</p></div><div data-tk="ring" role="progressbar" aria-label="Connecting"></div></div>`;
  },
};

export const Ring: StoryObj = {
  render: () =>
    `<div class="demo-row">${[
      ['s', 25],
      ['m', 64],
      ['l', 90],
    ]
      .map(
        ([scale, value]) =>
          `<div data-tk="ring"${scaled(String(scale))} role="progressbar" aria-label="Backup ${scale}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" style="--tk-progress:${Number(value) / 100}"><span data-part="value">${value}%</span></div>`,
      )
      .join('')}</div>`,
};

export const Kinds: StoryObj = {
  render: () =>
    `<div class="demo-progress">${[
      ['done', 'Backup', 100, 'Finished'],
      ['warning', 'Storage', 82, '82%, almost full'],
      ['error', 'Upload', 40, 'Stopped at 40%'],
    ]
      .map(([kind, name, value, text]) => {
        const id = unique('kind');
        return `<div data-tk="measure"><label for="${id}">${name}</label><span data-part="value">${text}</span><progress id="${id}" data-tk="progress" data-kind="${kind}" max="100" value="${value}"></progress></div>`;
      })
      .join('')}</div>`,
};

export const Meter: StoryObj = {
  render: () => {
    const id = unique('meter');
    return `<div class="demo-progress"><div data-tk="measure"><label for="${id}">Storage</label><span data-part="value">48 of 64 GB</span><meter id="${id}" data-tk="meter" min="0" max="64" value="48">48 of 64 GB</meter></div></div>`;
  },
};
