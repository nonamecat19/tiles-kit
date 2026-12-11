import { wall as wallOf } from '@tiles-kit/core';
import type { WallInfo, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { addons } from 'storybook/preview-api';
import { expect, waitFor } from 'storybook/test';
import { settingArgs, wallArgTypes } from '../../src/argtypes.ts';
import { demoWall, setGlobalMode } from '../../src/demo/index.ts';
import { button, codeBlock, facts, h, lab, live, toggle } from '../../src/lab/index.ts';
import type { Mounted } from '../../src/lab/index.ts';
import { attributeCode, codeOf, globalCode, scriptCode, variableCode } from './kit/code.ts';
import { eventLog } from './kit/log.ts';
import { drag, domOrder, overlaps, ready, settled, tileOf } from './kit/play.ts';
import { factsOf, followStage, resizable, shuffle } from './kit/tools.ts';
import './kit/kit.css';

const LETTERS: Record<string, string> = {
  clock: 'c',
  date: 'd',
  mail: 'm',
  new: 'n',
  sky: 's',
  music: 'u',
  play: 'p',
  cpu: 'r',
  tasks: 't',
  add: 'a',
  theme: 'h',
  build: 'b',
  vol: 'v',
  edit: 'e',
};

const AREAS = {
  4: [
    'cccc',
    'cccc',
    'ccdd',
    'mmrr',
    'mnrr',
    'ssss',
    'ssss',
    'uuuu',
    'uuup',
    'tttt',
    'tttt',
    'ttta',
    'hhhh',
    'hhhh',
    'bbbb',
    'bbbb',
    'bbbb',
    'vvvv',
    'vvvv',
    'eeee',
  ],
  8: [
    'ccccccmm',
    'ccccccmm',
    'ccccddmn',
    'uuuussss',
    'uuupssss',
    'ttttbbbb',
    'ttttbbbb',
    'tttabbbb',
    'rrhhhvvv',
    'rrhhhvvv',
    'eeeeeeee',
  ],
};

const shown = (args: WallOptions): WallOptions => {
  if (args.layout === 'areas') return args;
  const { areas: _, ...rest } = args;
  return rest;
};

function playground(args: WallOptions): Mounted<WallOptions> {
  const demo = demoWall({
    frame: 'small',
    wall: args,
    onTheme: (theme) => addons.getChannel().emit('updateGlobals', { globals: { theme } }),
    onMode: setGlobalMode,
  });
  const el = demo.querySelector<HTMLElement>('[data-wall]')!;
  for (const node of el.querySelectorAll<HTMLElement>('[data-tile]'))
    node.dataset['area'] = LETTERS[node.dataset['tile']!]!;
  const api = demo.demo.wall;
  const log = eventLog();
  const info = facts();
  const js = codeBlock({ label: 'Module' });
  const iife = codeBlock({ label: 'Global TilesKit' });
  const attributes = codeBlock({ label: 'Attributes' });
  const variables = codeBlock({ label: 'CSS variables' });
  const paint = (all: WallOptions) => {
    const now = shown(all) as Record<string, unknown>;
    js.set(scriptCode(now));
    iife.set(globalCode(now));
    attributes.set(attributeCode(now));
    variables.set(variableCode(now));
    demo.style.overflowX = all.layout === 'rail' ? 'auto' : '';
  };
  log.watch(el);
  el.addEventListener('tk-layout', (event) => info.set(factsOf((event as CustomEvent<WallInfo>).detail)));
  const start = api.save();
  const editing = toggle({ label: 'Editing', value: false, onChange: (on) => void api.edit(on) });
  paint(args);
  const stop = followStage(demo, (theme, mode) => {
    demo.demo.setTheme(theme);
    demo.demo.setMode(mode);
  });
  return {
    element: lab({
      label: 'Playground',
      stage: [
        h(
          'div',
          { class: 'lab-row' },
          button('Shuffle', () => shuffle(api)),
          button('Starting order', () => void api.load(start), true),
          editing.element,
        ),
        resizable(h('div', { class: 'wk-demo' }, demo)),
      ],
      output: [
        info.element,
        log.element,
        h(
          'div',
          { class: 'wk-grid', style: '--wk-min:420px' },
          js.element,
          iife.element,
          attributes.element,
          variables.element,
        ),
      ],
    }),
    update(changed, all) {
      paint(all);
      api.set(changed);
    },
    destroy() {
      stop();
      demo.demo.destroy();
    },
  };
}

const meta: Meta<WallOptions> = {
  title: 'Wall/Playground',
  id: 'wall-playground',
  tags: ['!autodocs'],
  parameters: {
    tilesKit: { surface: 'lab' },
    docs: codeOf<WallOptions>((args) => scriptCode(shown(args) as Record<string, unknown>), 'ts'),
  },
  argTypes: wallArgTypes,
  render: live(playground),
};

export default meta;

export const Playground: StoryObj<WallOptions> = {
  name: 'All settings',
  args: { ...settingArgs, areas: AREAS },
  play: async ({ canvasElement, step }) => {
    const { el, api } = await ready(canvasElement);
    await step('Tiles do not overlap', async () => {
      await expect(overlaps(el, api.info()!)).toEqual([]);
    });
    await step('Dragging changes the DOM order', async () => {
      const before = api.save();
      api.edit(true);
      const to = tileOf(el, 'sky').getBoundingClientRect();
      await drag(el, tileOf(el, 'clock'), to.left + to.width / 2, to.top + to.height / 2);
      await settled(el);
      await expect(domOrder(el)).toEqual(api.info()!.order);
      await expect(domOrder(el)).not.toEqual(before.order);
      api.edit(false);
      api.load(before);
      await waitFor(() => expect(domOrder(el)).toEqual(before.order));
    });
    await step('Calling wall(el) again returns the same wall', async () => {
      await expect(wallOf(el)).toBe(api);
    });
  },
};

export const Themed: StoryObj<WallOptions> = {
  name: 'Values from the theme',
  args: { areas: AREAS },
};
