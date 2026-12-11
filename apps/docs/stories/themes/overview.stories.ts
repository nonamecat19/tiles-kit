import type { Meta, StoryObj } from '@storybook/html-vite';
import { presets } from '@tiles-kit/themes';
import { h, note, p, rich } from '../../src/demo/doc';
import {
  PREVIEW_TILES,
  THEME_NOTES,
  demoWall,
  lazy,
  keep,
  page,
  pageCleanup,
  pageParameters,
  storyLink,
  track,
} from '../../src/demo';
import type { DemoWallElement } from '../../src/demo';
import { presetStory } from './theme-page';

const meta: Meta = {
  title: 'Themes/Overview',
  id: 'themes-overview',
  tags: ['!autodocs'],
  parameters: pageParameters,
  beforeEach: pageCleanup,
};

export default meta;

export const Overview: StoryObj = {
  name: 'Overview',
  render: keep(() =>
    page((context) => {
      const walls = new Set<DemoWallElement>();
      context.onMode((mode) => walls.forEach((wall) => wall.demo.setMode(mode)));
      const cards = Object.values(presets).map(({ name, label }) => {
        const slot = h('div', { class: 'doc-stage doc-slot' });
        lazy(slot, () => {
          const wall = demoWall({
            theme: name,
            mode: context.mode,
            tiles: PREVIEW_TILES,
            frame: 'small',
            running: false,
          });
          walls.add(wall);
          return track(wall, () => {
            walls.delete(wall);
            wall.demo.destroy();
          });
        });
        return h(
          'section',
          { 'aria-label': label },
          h(
            'h2',
            { style: 'margin-top:0' },
            h('a', { href: storyLink(presetStory(name)), target: '_top' }, label ?? name),
            ' ',
            h('code', {}, name),
          ),
          p(THEME_NOTES[name]!.about),
          slot,
        );
      });
      return [
        h('h1', {}, 'Themes'),
        p(
          'A theme is a set of CSS variables. It sets colors, tile shape, fonts and motion. The markup is the same for all themes.',
          'doc-lead',
        ),
        p(
          'There are 13 ready-made themes. Each has a light and a dark version. The walls below are real: you can press them, and the slider moves.',
        ),
        h('div', { class: 'doc-bar' }, context.modeChoice()),
        h('div', { class: 'doc-grid' }, ...cards),
        h('h2', {}, 'Known issues'),
        note('These items await a decision. The presets have not been changed yet.'),
        h(
          'ul',
          {},
          ...Object.entries(THEME_NOTES).flatMap(([name, notes]) =>
            notes.issues.map((issue) => h('li', {}, `${presets[name]!.label}: `, rich(issue))),
          ),
        ),
        p(
          'A theme cannot be nested in another theme: the outer theme’s tone rules also apply to the inner tiles. Several themes side by side work, as on this page.',
        ),
        p(
          'A Chromium limit: if the wall’s parent has `border-radius` together with `overflow: hidden`, `backdrop-filter` in tiles is clipped incorrectly. Round the scene `[data-scene]` itself, not the wall’s parent. The ready-made themes do not use `backdrop-filter`; this concerns the `glass`, `frost` and `smoke` materials.',
        ),
      ];
    }),
  ),
};
