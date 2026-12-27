import { wall as wallOf } from '@tiles-kit/core';
import type { AreaGrid, WallOptions } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { addons } from 'storybook/preview-api';
import { expect, waitFor } from 'storybook/test';
import { settingArgs, wallArgTypes } from '../../src/argtypes.ts';
import { demoWall } from '../../src/demo/index.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live, setGlobalMode } from '../../src/story/index.ts';
import type { Mounted } from '../../src/story/index.ts';
import { button, codeBlock, h, toggle } from '../../src/ui/index.ts';
import { attributeCode, codeOf, globalCode, scriptCode, variableCode } from './kit/code.ts';
import { eventLog } from './kit/log.ts';
import { drag, domOrder, overlaps, ready, settled, tileOf } from './kit/play.ts';
import { factsOf, followStage, resizable, shuffle } from './kit/tools.ts';
import './kit/kit.css';

const TILES: Record<string, string> = {
  c: 'clock',
  d: 'date',
  m: 'mail',
  n: 'new',
  s: 'sky',
  u: 'music',
  p: 'play',
  r: 'cpu',
  t: 'tasks',
  a: 'add',
  h: 'theme',
  b: 'build',
  v: 'vol',
  e: 'edit',
};

const named = (...rows: string[]): AreaGrid => rows.map((row) => [...row].map((letter) => TILES[letter]!));

const AREAS = {
  4: named(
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
  ),
  8: named(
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
  ),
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
  el.addEventListener('tk-layout', (event) => info.set(factsOf(event.detail)));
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

const { tiles: _tiles, ...argTypes } = wallArgTypes;

const meta: Meta<WallOptions> = {
  title: 'Wall/Playground',
  id: 'wall-playground',
  tags: ['!autodocs'],
  parameters: {
    tilesKit: { surface: 'lab' },
    docs: codeOf<WallOptions>((args) => scriptCode(shown(args) as Record<string, unknown>), 'ts'),
  },
  argTypes,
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
