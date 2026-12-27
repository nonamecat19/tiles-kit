import type { Meta, StoryObj } from '@storybook/html-vite';
import { menu, mount } from '@tiles-kit/components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { unique } from '../../src/showcase/markup.ts';
import { menuHtml, opener } from './menu.sample.ts';
import './overlays.css';
import './trial.css';

interface Args {
  tone: 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
  side: 'top' | 'bottom' | 'start' | 'end';
  align: 'start' | 'center' | 'end';
}

const attributes = (a: Args) =>
  [
    ` data-tone="${a.tone}"`,
    a.scale !== 'm' && ` data-scale="${a.scale}"`,
    a.side !== 'bottom' && ` data-side="${a.side}"`,
    a.align !== 'start' && ` data-align="${a.align}"`,
  ]
    .filter(Boolean)
    .join('');

const meta: Meta<Args> = {
  title: 'Components/Menu',
  id: 'components-menu',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { tone: 'c', scale: 'm', side: 'bottom', align: 'start' },
  argTypes: {
    tone: choice('Look', 'The tile tone that paints the menu.', ['a', 'b', 'c', 'd']),
    scale: choice('Look', 'Least item height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    side: choice(
      'Place',
      'Wanted side. If there is no room, the opposite side is used.',
      ['top', 'bottom', 'start', 'end'],
      'bottom',
    ),
    align: choice('Place', 'Which edges of the button and the menu meet.', ['start', 'center', 'end'], 'start'),
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.className = 'overlay-stage';
    const id = unique('menu');
    let page: { destroy(): void } | undefined;
    const paint = (now: Args) => {
      page?.destroy();
      element.innerHTML = `${opener(id)}${menuHtml(id, attributes(now))}`;
      page = mount(element);
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => page?.destroy(),
    };
  }),
  parameters: {
    docs: {
      source: {
        transform: (_: string, context: { args: Args }) =>
          `${opener('wall-menu')}\n${menuHtml('wall-menu', attributes(context.args))}`,
        language: 'html',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Wall' });
    const box = canvasElement.querySelector<HTMLElement>('[data-tk="menu"]')!;
    button.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(within(canvasElement).getByRole('menu', { name: 'Wall' })).toBeVisible());
    await expect(document.activeElement).toHaveTextContent('Rename');
    await userEvent.keyboard('{End}');
    await expect(document.activeElement).toHaveTextContent('Delete');
    await userEvent.keyboard('{Escape}');
    await expect(box.matches(':popover-open')).toBe(false);
    await expect(document.activeElement).toBe(button);
  },
};

export const Choices: StoryObj = {
  render: live(() => {
    const id = unique('view');
    const element = document.createElement('div');
    element.className = 'overlay-stage';
    element.innerHTML = `${opener(id, 'View')}<div id="${id}" data-tk="menu" data-tone="c" popover><div data-part="panel">
      <button type="button" data-part="item" role="menuitemcheckbox" aria-checked="true">Show the grid</button>
      <button type="button" data-part="item" role="menuitemcheckbox" aria-checked="false">Show the names</button>
      <hr>
      <div role="group" aria-labelledby="${id}-order"><span data-part="label" id="${id}-order">Order</span>
      <button type="button" data-part="item" role="menuitemradio" aria-checked="true">By name</button>
      <button type="button" data-part="item" role="menuitemradio" aria-checked="false">By date</button></div></div></div>`;
    const page = mount(element);
    return { element, destroy: () => page.destroy() };
  }),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(view.getByRole('button', { name: 'View' }));
    const names = await view.findByRole('menuitemcheckbox', { name: 'Show the names' });
    names.focus();
    await userEvent.keyboard(' ');
    await expect(names).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(names).toBeVisible());
    await userEvent.keyboard('{Escape}');
  },
};

export const Context: StoryObj = {
  name: 'At a point',
  render: live(() => {
    const id = unique('context');
    const element = document.createElement('div');
    element.innerHTML = `<div class="overlay-area" tabindex="0" role="group" aria-label="Wall">Press here with the right button</div>${menuHtml(id, ' data-tone="c" data-scale="s" aria-label="Wall actions"')}`;
    const list = menu(element.querySelector<HTMLElement>('[data-tk="menu"]')!);
    element.querySelector<HTMLElement>('.overlay-area')!.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      list.open(event);
    });
    return { element, destroy: () => list.destroy() };
  }),
};
