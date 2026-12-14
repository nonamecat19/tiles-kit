import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, userEvent, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { CLOCK, HOME, body, sample, start } from './list.sample.ts';
import { PLUS } from '../../src/showcase/markup.ts';
import './list.css';

interface Args {
  look: 'lines' | 'plain' | 'cards';
  scale: 's' | 'm' | 'l';
  tone: 'none' | 'a' | 'b' | 'c' | 'd';
  rows: 'links' | 'buttons' | 'text';
  notes: boolean;
  icons: boolean;
  truncate: boolean;
}

const ROOMS = [
  ['Kitchen', 'Four tiles, the oven clock and the shopping list for the weekend', '12 min'],
  ['Hall', 'Two tiles', '5 min'],
  ['Living room with the big window', 'Nine tiles', '31 min'],
] as const;

const html = (a: Args) => {
  const attributes = [
    a.look !== 'lines' && `data-look="${a.look}"`,
    a.scale !== 'm' && `data-scale="${a.scale}"`,
    a.tone !== 'none' && `data-tone="${a.tone}"`,
    a.truncate && 'data-truncate',
  ].filter(Boolean);
  return `<ul role="list" data-tk="list" aria-label="Rooms"${attributes.map((x) => ` ${x}`).join('')}>
${ROOMS.map(([name, note, end], i) => {
  const content = `${a.icons ? (i ? CLOCK : HOME) : ''}${body(name, a.notes ? note : '')}<span data-part="end">${end}</span>`;
  if (a.rows === 'text') return `  <li data-part="row">${content}</li>`;
  return a.rows === 'links'
    ? `  <li><a data-part="row" href="#${name.split(' ')[0]!.toLowerCase()}"${i ? '' : ' aria-current="page"'}>${content}</a></li>`
    : `  <li><button type="button" data-part="row"${i ? '' : ' aria-current="true"'}>${content}</button></li>`;
}).join('\n')}
</ul>`;
};

const meta: Meta<Args> = {
  title: 'Components/List',
  id: 'components-list',
  tags: ['!autodocs'],
};

export default meta;

const framed = (markup: string) => {
  const element = document.createElement('div');
  element.className = 'demo-list';
  element.innerHTML = markup;
  element.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) e.preventDefault();
  });
  return element;
};

export const Playground: StoryObj<Args> = {
  args: { look: 'lines', scale: 'm', tone: 'none', rows: 'links', notes: true, icons: true, truncate: false },
  argTypes: {
    look: choice('Look', 'Lines between rows, no lines, or separate rows.', ['lines', 'plain', 'cards'], 'lines'),
    scale: choice('Look', 'Least row height: 36, 44 or 56 px.', ['s', 'm', 'l'], 'm'),
    tone: choice('Look', 'Paints the list like a tile of this tone.', ['none', 'a', 'b', 'c', 'd'], 'none'),
    rows: choice('Content', 'What a row is.', ['links', 'buttons', 'text']),
    notes: flag('Content', 'The second line.', true),
    icons: flag('Content', 'An icon before the text.', true),
    truncate: flag('Content', 'Long text stays on one line and ends with an ellipsis.', false),
  },
  render: (args) => framed(html(args)),
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => html(context.args), language: 'html' } },
  },
  play: async ({ canvasElement, args }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Rooms' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    if (args.rows === 'links')
      await expect(within(list).getByRole('link', { name: /Kitchen/ })).toHaveAttribute('aria-current', 'page');
  },
};

export const Tasks: StoryObj = {
  render: () =>
    framed(
      `<ul role="list" data-tk="list" aria-label="To do">${[
        ['Buy grout', true],
        ['Cut the corner tile', false],
        ['Call Ann about the window', false],
      ]
        .map(
          ([name, done]) =>
            `<li><label data-part="row"><input type="checkbox" data-tk="checkbox"${done ? ' checked' : ''}>${body(String(name))}</label></li>`,
        )
        .join('')}</ul>`,
    ),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    const box = view.getByRole('checkbox', { name: 'Cut the corner tile' });
    await userEvent.click(view.getByText('Cut the corner tile'));
    await expect(box).toBeChecked();
    await expect(getComputedStyle(view.getByText('Cut the corner tile')).textDecorationLine).toBe('line-through');
    await userEvent.click(box);
  },
};

export const Selection: StoryObj = {
  render: () => {
    const element = framed(sample());
    start(element);
    return element;
  },
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(view.getByRole('button', { name: /Hall/ }));
    await expect(view.getByRole('button', { name: /Hall/ })).toHaveAttribute('aria-current', 'true');
    await expect(view.getByRole('button', { name: /Kitchen/ })).not.toHaveAttribute('aria-current');
  },
};

export const Actions: StoryObj = {
  render: () =>
    framed(
      `<ul role="list" data-tk="list" data-look="cards" aria-label="Walls">${['Kitchen', 'Hall'].map((name) => `<li><a data-part="row" href="#open">${body(name, 'Opens the wall')}</a><button type="button" data-tk="button" data-look="plain" data-scale="s" data-icon aria-label="Add a tile to ${name}">${PLUS}</button></li>`).join('')}</ul>`,
    ),
};

export const Numbered: StoryObj = {
  render: () =>
    framed(
      `<ol role="list" data-tk="list" data-tone="c" aria-label="Steps">${[
        ['Lay the base', 'Two hours'],
        ['Set the tiles', 'One day'],
        ['Fill the seams', 'After 24 hours'],
      ]
        .map(([name, note]) => `<li data-part="row">${body(name!, note)}</li>`)
        .join('')}</ol>`,
    ),
};

export const Empty: StoryObj = {
  render: () => {
    const element = framed(
      '<ul role="list" data-tk="list" aria-label="Guests"></ul><p data-part="empty">No guests yet</p><div><button type="button" data-tk="button" data-look="line">Add a guest</button></div>',
    );
    const list = element.querySelector('ul')!;
    element.querySelector('button')!.addEventListener('click', () => {
      const li = document.createElement('li');
      li.setAttribute('data-part', 'row');
      li.innerHTML = body(`Guest ${list.children.length + 1}`);
      list.append(li);
    });
    return element;
  },
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await expect(view.getByText('No guests yet')).toBeVisible();
    await userEvent.click(view.getByRole('button', { name: 'Add a guest' }));
    await expect(view.getByText('No guests yet')).not.toBeVisible();
  },
};
