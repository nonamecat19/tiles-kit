import type { Meta, StoryObj } from '@storybook/html-vite';
import { tabs } from '@tiles-kit/components';
import type { Tabs, TabsChange } from '@tiles-kit/components';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { live } from '../../src/lab/index.ts';
import { NAME_FIELD, unique } from './markup.ts';
import './trial.css';
import './tabs.css';

interface Args {
  look: 'solid' | 'line';
  scale: 's' | 'm' | 'l';
  vertical: boolean;
  disabled: boolean;
  manual: boolean;
  count: number;
  onChange?: (id: string) => void;
}

const PAGES = [
  ['Size', 'Four columns and three rows. The wall keeps this on every screen wider than 700 px.'],
  ['Color', 'Each tile takes one of the four tones of the theme.'],
  ['Motion', 'Tiles move on springs. The front edge runs ahead of the back one.'],
  ['Share', 'Anyone with the link can look at the wall.'],
  ['History', 'The last twenty changes are kept.'],
  ['Export', 'The wall can be saved as HTML.'],
  ['Keyboard', 'Every action has a key.'],
  ['People', 'Three people can edit this wall.'],
] as const;

interface Markup {
  id: string;
  look?: string;
  scale?: string;
  vertical?: boolean;
  disabled?: boolean;
  count?: number;
}

const html = ({ id, look = 'solid', scale = 'm', vertical = false, disabled = false, count = 4 }: Markup) => {
  const pages = PAGES.slice(0, count);
  const slug = (title: string) => `${id}-${title.toLowerCase()}`;
  const attributes = [
    look !== 'solid' && `data-look="${look}"`,
    scale !== 'm' && `data-scale="${scale}"`,
    vertical && 'data-vertical',
  ].filter(Boolean);
  return `<div data-tk="tabs"${attributes.map((x) => ` ${x}`).join('')}>
  <nav data-part="list" aria-label="Wall settings">
${pages.map(([title], i) => `    <a data-part="tab" href="#${slug(title)}"${disabled && i === 2 ? ' aria-disabled="true"' : ''}>${title}</a>`).join('\n')}
  </nav>
${pages.map(([title, text]) => `  <section data-part="panel" id="${slug(title)}">\n    <h3 data-part="title">${title}</h3>\n    <p>${text}</p>\n  </section>`).join('\n')}
</div>`;
};

const mounted = (content: () => string, className = 'tabs-demo') =>
  live(() => {
    const element = document.createElement('div');
    element.className = className;
    element.innerHTML = content();
    const all: Tabs[] = [...element.querySelectorAll<HTMLElement>('[data-tk="tabs"]')].map((el) => tabs(el));
    return { element, destroy: () => all.forEach((one) => one.destroy()) };
  });

const meta: Meta<Args> = {
  title: 'Components/Tabs',
  id: 'components-tabs',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { look: 'solid', scale: 'm', vertical: false, disabled: false, manual: false, count: 4, onChange: fn() },
  argTypes: {
    look: choice('Look', 'A filled marker or a thick line.', ['solid', 'line'], 'solid'),
    scale: choice('Look', 'Height of a tab: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    vertical: flag('Look', 'The list stands beside the panel.', false),
    count: {
      description: 'Number of tabs. A list wider than its place scrolls.',
      control: { type: 'range', min: 2, max: 8, step: 1 },
      table: { category: 'Content', type: { summary: 'number' } },
    },
    disabled: flag('State', 'The third tab cannot be selected.', false),
    manual: flag('Behavior', 'Arrows only move focus, Enter or Space selects.', false),
    onChange: { table: { disable: true } },
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.className = 'tabs-demo';
    const id = unique('tabs');
    let api: Tabs | undefined;
    const paint = (now: Args) => {
      const selected = api?.selected;
      api?.destroy();
      element.innerHTML = html({ id, ...now });
      api = tabs(element.firstElementChild as HTMLElement, {
        manual: now.manual,
        onChange: (next) => now.onChange?.(next),
      });
      if (selected && element.querySelector(`#${selected}`)) api.select(selected);
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => api?.destroy(),
    };
  }),
  parameters: {
    docs: {
      source: {
        transform: (_: string, context: { args: Args }) => html({ id: 'wall', ...context.args }),
        language: 'html',
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const view = within(canvasElement);
    const [first, second] = view.getAllByRole('tab');
    first!.focus();
    await userEvent.keyboard(args.vertical ? '{ArrowDown}' : '{ArrowRight}');
    await expect(document.activeElement).toBe(second);
    if (args.manual) await userEvent.keyboard('{Enter}');
    await expect(second).toHaveAttribute('aria-selected', 'true');
    await expect(args.onChange).toHaveBeenCalledOnce();
    await expect(canvasElement.querySelectorAll('[data-part="panel"]:not([hidden])')).toHaveLength(1);
    await userEvent.keyboard('{Home}');
    if (args.manual) await userEvent.keyboard('{Enter}');
    await expect(first).toHaveAttribute('aria-selected', 'true');
  },
};

export const Looks: StoryObj = {
  render: mounted(() => `${html({ id: unique('look') })}${html({ id: unique('look'), look: 'line' })}`),
};

export const Sizes: StoryObj = {
  render: mounted(() => ['s', 'm', 'l'].map((scale) => html({ id: unique('scale'), scale, count: 3 })).join('')),
};

export const Vertical: StoryObj = {
  render: mounted(
    () =>
      `${html({ id: unique('side'), vertical: true, disabled: true })}${html({ id: unique('side'), vertical: true, look: 'line', count: 3 })}`,
  ),
};

export const Overflow: StoryObj = {
  name: 'Long list',
  render: mounted(() => `<div style="max-width:340px">${html({ id: unique('long'), count: 8 })}</div>`),
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector<HTMLElement>('[data-part="list"]')!;
    const all = within(canvasElement).getAllByRole('tab');
    all[0]!.focus();
    await userEvent.keyboard('{End}');
    await waitFor(
      () =>
        expect(all.at(-1)!.getBoundingClientRect().right).toBeLessThanOrEqual(list.getBoundingClientRect().right + 1),
      { timeout: 3000 },
    );
    await userEvent.keyboard('{Home}');
  },
};

export const InTile: StoryObj = {
  name: 'In a tile',
  render: mounted(() => {
    const id = unique('tile');
    return `<div class="tabs-tile" data-tk="surface" data-tone="c"><div data-tk="tabs"><nav data-part="list" aria-label="Wall"><a data-part="tab" href="#${id}-name">Name</a><a data-part="tab" href="#${id}-share">Share</a></nav><section data-part="panel" id="${id}-name"><h3 data-part="title">Name</h3>${NAME_FIELD.replace('<label>', `<label for="${id}-input">`).replace('<input', `<input id="${id}-input"`)}</section><section data-part="panel" id="${id}-share"><h3 data-part="title">Share</h3><p>Anyone with the link can look.</p></section></div></div>`;
  }),
};

export const Guard: StoryObj = {
  name: 'Stopping a change',
  render: live(() => {
    const element = document.createElement('div');
    element.className = 'tabs-demo';
    const id = unique('guard');
    element.innerHTML = `<label style="display:flex;align-items:center;gap:10px;min-height:44px"><input type="checkbox" style="width:20px;height:20px"> Unsaved changes</label>${html({ id, count: 3 })}<output aria-live="polite">Nothing has happened yet</output>`;
    const box = element.querySelector('input')!;
    const output = element.querySelector('output')!;
    const root = element.querySelector<HTMLElement>('[data-tk="tabs"]')!;
    const api = tabs(root);
    root.addEventListener('tk-change', (e) => {
      const { id: next, from } = (e as CustomEvent<TabsChange>).detail;
      if (box.checked) e.preventDefault();
      output.textContent = `${box.checked ? 'Stopped' : 'Changed'}: ${from.replace(`${id}-`, '')} → ${next.replace(`${id}-`, '')}`;
    });
    return { element, destroy: () => api.destroy() };
  }),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(view.getByRole('checkbox'));
    await userEvent.click(view.getByRole('tab', { name: 'Color' }));
    await expect(view.getByRole('tab', { name: 'Size' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(view.getByRole('checkbox'));
    await userEvent.click(view.getByRole('tab', { name: 'Color' }));
    await expect(view.getByRole('tab', { name: 'Color' })).toHaveAttribute('aria-selected', 'true');
  },
};

export const NoScript: StoryObj = {
  name: 'Without JavaScript',
  render: () => `<div class="tabs-demo">${html({ id: unique('plain'), count: 3 })}</div>`,
};
