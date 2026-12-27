import type { Meta, StoryObj } from '@storybook/html-vite';
import { presets } from '@tiles-kit/themes';
import type { Mode, ThemeName } from '@tiles-kit/themes';
import { addons } from 'storybook/preview-api';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { demoWall } from '../../src/demo/index.ts';
import { THEME_NAMES, THEME_NOTES } from '../../src/reference/index.ts';
import { live } from '../../src/story/index.ts';
import { h, rich } from '../../src/ui/index.ts';
import { sheet } from '../../src/showcase/sheet.ts';
import type { Place, Sheet } from '../../src/showcase/sheet.ts';
import '../../src/showcase/showcase.css';

const meta: Meta = {
  title: 'Themes/Showcase',
  id: 'themes-showcase',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'none', pad: false }, controls: { disable: true }, actions: { disable: true } },
};

export default meta;

const tell = (globals: { theme?: string; mode?: string }) => addons.getChannel().emit('updateGlobals', { globals });

const set = <T extends string>(label: string, values: readonly [T, string][], pick: (value: T) => void) => {
  const buttons = values.map(([value, text]) => {
    const one = h('button', { type: 'button' }, text);
    one.addEventListener('click', () => pick(value));
    return [value, one] as const;
  });
  return {
    element: h(
      'div',
      { class: 'show-set', role: 'group', 'aria-label': label },
      h('span', { 'aria-hidden': 'true' }, label),
      ...buttons.map(([, one]) => one),
    ),
    mark: (now: T) => buttons.forEach(([value, one]) => one.setAttribute('aria-pressed', String(value === now))),
  };
};

export const EveryElement: StoryObj = {
  name: 'Every element, every option',
  render: live((_args, context) => {
    let theme = String(context.globals.theme);
    let mode = String(context.globals.mode) as Mode;
    let place: Place = 'c';
    const show = () => {
      element.dataset['look'] = mode;
      for (const chip of chips) {
        chip.dataset['mode'] = mode;
        chip.setAttribute('aria-pressed', String(chip.dataset['theme'] === theme));
      }
      modes.mark(mode);
      places.mark(place);
      board.demo.setTheme(theme);
      board.demo.setMode(mode);
      page.look(theme, mode, place);
    };
    const chips = Object.values(presets).map(({ name, label }) => {
      const chip = h(
        'button',
        { type: 'button', class: 'show-theme', 'data-theme': name },
        h('b', {}, label ?? name),
        h(
          'span',
          { 'aria-hidden': 'true' },
          ...['a', 'b', 'c', 'd'].map((tone) => h('i', { 'data-tk': '', 'data-tone': tone })),
        ),
      );
      chip.addEventListener('click', () => {
        theme = name;
        show();
        tell({ theme });
      });
      return chip;
    });
    const modes = set<Mode>(
      'Mode',
      [
        ['light', 'Light'],
        ['dark', 'Dark'],
      ],
      (next) => {
        mode = next;
        show();
        tell({ mode });
      },
    );
    const places = set<Place>(
      'Behind',
      [
        ['page', 'Page'],
        ['a', 'a'],
        ['b', 'b'],
        ['c', 'c'],
        ['d', 'd'],
      ],
      (next) => {
        place = next;
        show();
      },
    );
    const board = demoWall({
      theme,
      mode,
      onTheme: (name) => tell({ theme: name }),
      onMode: (next) => tell({ mode: next }),
    });
    const page: Sheet = sheet(theme, mode, { place });
    const element = h(
      'div',
      { class: 'show' },
      h(
        'div',
        { class: 'show-bar' },
        h('div', { class: 'show-themes', role: 'group', 'aria-label': 'Theme' }, ...chips),
        modes.element,
        places.element,
      ),
      h('div', { class: 'show-wall' }, board),
      page.element,
    );
    show();
    return {
      element,
      update(_changed, _all, next) {
        theme = String(next.globals.theme);
        mode = String(next.globals.mode) as Mode;
        show();
      },
      destroy() {
        board.demo.destroy();
        page.destroy();
      },
    };
  }),
  play: async ({ canvasElement, step }) => {
    const page = canvasElement.querySelector<HTMLElement>('.show-sheet')!;
    const bar = within(canvasElement.querySelector<HTMLElement>('.show-bar')!);
    await waitFor(() => expect(page.dataset['live']).toBe(''));
    await expect(page.querySelectorAll('.show-card')).toHaveLength(15);
    await step('Chart values stay inside their charts', async () => {
      const values = [...page.querySelectorAll<HTMLElement>('[data-tk="bars"] [data-part="value"]')];
      await expect(values.length).toBeGreaterThan(0);
      for (const value of values) {
        const chart = value.closest('[data-tk="bars"]')!.getBoundingClientRect();
        const { top, bottom } = value.getBoundingClientRect();
        await expect(top).toBeGreaterThan(chart.top - 1);
        await expect(bottom).toBeLessThan(chart.bottom + 1);
      }
    });
    const first = page.dataset['theme'] as ThemeName;
    await step('A chip repaints the wall and every element', async () => {
      await userEvent.click(bar.getByRole('button', { name: 'Keys' }));
      await expect(page.dataset['theme']).toBe('keys');
      await userEvent.click(bar.getByRole('button', { name: 'b' }));
      await expect(page.querySelectorAll('.show-body[data-tone="b"]')).toHaveLength(15);
    });
    await userEvent.click(bar.getByRole('button', { name: 'c' }));
    await userEvent.click(bar.getByRole('button', { name: presets[first].label! }));
    await expect(page.dataset['theme']).toBe(first);
  },
};

export const AllThemes: StoryObj = {
  name: 'All themes, light and dark',
  render: live(() => {
    const made: Sheet[] = [];
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          watch.unobserve(target);
          const name = (target as HTMLElement).dataset['name']!;
          const both = ['light', 'dark'].map((mode) => sheet(name, mode, { short: true, heading: 'h3' }));
          made.push(...both);
          target.append(...both.map((one) => one.element));
          (target as HTMLElement).style.minHeight = '0';
        }
      },
      { rootMargin: '600px 0px' },
    );
    const element = h(
      'div',
      { class: 'show', 'data-look': 'light' },
      h(
        'div',
        { class: 'show-intro' },
        h('h1', {}, 'All themes, light and dark'),
        h(
          'p',
          {},
          'The same elements in all 13 themes. Everything here works: open a dialog, drag a slider, switch a tab.',
        ),
      ),
      ...THEME_NAMES.map((name) => {
        const { label } = presets[name];
        const both = h('div', { class: 'show-both', 'data-name': name });
        watch.observe(both);
        return h(
          'section',
          { class: 'show-theme-row', 'aria-label': label ?? name },
          h('h2', {}, label ?? name),
          h('p', {}, rich(THEME_NOTES[name].about)),
          both,
        );
      }),
    );
    return {
      element,
      destroy() {
        watch.disconnect();
        for (const one of made) one.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.show-theme-row')).toHaveLength(13);
    await waitFor(() =>
      expect(canvasElement.querySelectorAll('.show-sheet[data-live]').length).toBeGreaterThanOrEqual(2),
    );
  },
};
