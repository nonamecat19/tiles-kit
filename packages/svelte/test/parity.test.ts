import { readFileSync } from 'node:fs';
import { beforeAll, expect, test } from 'vitest';
import { masonry } from '@tiles-kit/themes';
import * as kit from '../src/index';
import { printBoth } from './parity.helpers';
import type { Piece } from './parity.helpers';

const ICON: Piece = { as: 'i', inside: 'icon' };
const noop = () => {};
const DATA = [
  { label: 'Mon', value: 3 },
  { label: 'Tue', value: 8, tone: 'b' },
  { label: 'Wed', value: null },
];
const TABS = [
  { id: 'x', label: 'X', content: 'x content', disabled: true },
  { id: 'y', label: 'Y', content: 'y content' },
];
const field = (inside: Piece, props = {}): Piece => ({
  as: 'Field',
  props: { label: 'Label', hint: 'Hint', ...props },
  inside,
});

const PIECES: Record<string, Piece[]> = {
  Theme: [
    { as: 'Theme', props: { theme: masonry, page: true, class: 'mine' }, inside: 'text' },
    { as: 'Theme', props: { theme: masonry, mode: 'dark', style: { padding: '20px' } } },
  ],
  Wall: [
    {
      as: 'Wall',
      props: { cols: 4, gap: 10, editing: true, opened: null, class: 'mine', style: { width: '600px' } },
      inside: { as: 'Tile', props: { id: 'a' }, inside: 'a' },
    },
  ],
  Tile: [
    {
      as: 'Tile',
      props: {
        id: 'a',
        size: { w: 2, h: 1, upTo: { 4: { w: 1, h: 1 } } },
        cut: { br: { w: 1, h: 1 } },
        tone: 'b',
        area: 'main',
        slot: 'x',
        material: 'glass',
        label: 'A',
        'aria-label': 'Name',
        class: 'mine',
      },
      inside: 'text',
    },
    { as: 'Tile', props: { id: 'b', 'aria-label': 'Press', onPress: noop }, inside: ICON },
  ],
  Button: [
    { as: 'Button', props: { look: 'hot', tone: 'b', scale: 's', icon: true, pressed: false }, inside: 'Go' },
    { as: 'Button', props: { kind: 'error', tone: 'b', busy: true, type: 'submit', 'aria-label': 'x' } },
  ],
  Field: [
    field({ as: 'Input' }),
    field({ as: 'Input', props: { id: 'own', 'aria-describedby': 'mine' } }, { id: 'given', class: 'mine' }),
    { as: 'Field', props: {}, slots: { label: ICON }, inside: { as: 'Input' } },
  ],
  Input: [
    { as: 'Input', props: { type: 'email', required: true, tone: 'b', scale: 'l', defaultValue: 'x' } },
    { as: 'Input', props: { type: 'password', scale: 's', before: 'a', after: 'b', reveal: 'Show' } },
    { as: 'Input', slots: { before: ICON } },
  ],
  Select: [
    { as: 'Select', props: { tone: 'b', scale: 's', name: 'x' }, inside: { as: 'option', inside: 'One' } },
    field({ as: 'Select', inside: { as: 'option', inside: 'One' } }),
  ],
  Textarea: [
    { as: 'Textarea', props: { rows: 3, tone: 'b', max: 5 } },
    field({ as: 'Textarea', props: { count: true, defaultValue: 'text' } }),
  ],
  Slider: [
    { as: 'Slider', props: { defaultValue: 20, scale: 's', style: { color: 'red' } } },
    { as: 'Slider', props: {} },
    field({
      as: 'Slider',
      props: {
        defaultValue: 5,
        min: 0,
        max: 10,
        step: 1,
        format: (n: number) => `${n} dB`,
        marks: [{ value: 0, label: 'Off' }, { value: 10 }],
      },
    }),
  ],
  Stepper: [
    { as: 'Stepper', props: { defaultValue: 2, min: 0, max: 9, step: 1, class: 'mine', scale: 's' } },
    field({ as: 'Stepper', props: { words: { less: 'Fewer', more: 'More' }, name: 'n' } }),
  ],
  Range: [
    { as: 'Range', props: { defaultValue: [20, 80], disabled: true, scale: 's', class: 'mine' } },
    field({
      as: 'Range',
      props: { min: 10, max: 60, step: 5, name: ['a', 'b'], labels: ['A', 'B'], format: (n: number) => `${n} k` },
    }),
  ],
  Tags: [
    { as: 'Tags', props: { defaultValue: ['a', 'b c'], name: 'x', class: 'mine', scale: 's' } },
    field({ as: 'Tags', props: { required: true } }),
  ],
  Search: [
    { as: 'Search', props: { clearLabel: 'Empty', class: 'mine', scale: 's', placeholder: 'Find' } },
    field({ as: 'Search', props: { defaultValue: 'x' }, slots: { icon: ICON } }),
  ],
  Rating: [
    { as: 'Rating', props: { defaultValue: 2, max: 3, name: 'x', required: true, empty: 'None', scale: 's' } },
    { as: 'Rating', props: { readOnly: true, value: 3.5, style: { color: 'red' } } },
    field({ as: 'Rating' }),
  ],
  FileInput: [
    { as: 'FileInput', props: { look: 'drop', scale: 's', multiple: true, accept: 'image/*' } },
    field({ as: 'FileInput' }),
  ],
  Checkbox: [
    { as: 'Checkbox', props: { defaultChecked: true, name: 'x', scale: 's' } },
    { as: 'Checkbox', props: { hint: 'Hint', 'aria-invalid': true }, inside: 'Text' },
  ],
  Radio: [
    { as: 'Radio', props: { name: 'x', value: 'a', defaultChecked: true } },
    { as: 'Radio', props: { name: 'x', value: 'b', scale: 's', hint: 'Hint' }, inside: 'Text' },
  ],
  Switch: [
    { as: 'Switch', props: { defaultChecked: true } },
    { as: 'Switch', props: { hint: 'Hint', scale: 's' }, inside: 'Text' },
  ],
  Choices: [
    {
      as: 'Choices',
      props: { legend: 'Legend', hint: 'Hint', error: 'Wrong' },
      inside: { as: 'Radio', props: { name: 'x', value: 'a' }, inside: 'A' },
    },
    {
      as: 'Choices',
      props: { legend: 'Legend', hideLegend: true, look: 'segments', scale: 's', wide: true, message: 'Text' },
      inside: { as: 'Checkbox', inside: 'A' },
    },
  ],
  Dialog: [
    {
      as: 'Dialog',
      props: { open: false, title: 'Title', closeLabel: 'Close', side: 'end', scale: 's', onClose: noop },
      slots: { actions: { as: 'DialogClose', props: { value: 'x' }, inside: 'Cancel' } },
      inside: 'text',
    },
    { as: 'Dialog', props: { open: true, 'aria-label': 'Name', form: false, tone: 'b', onClose: noop } },
  ],
  DialogClose: [{ as: 'DialogClose', props: { look: 'hot', class: 'mine' }, inside: 'Close' }],
  Confirm: [
    {
      as: 'Confirm',
      props: { open: false, title: 'Sure?', danger: true, busy: true, onConfirm: noop, onCancel: noop },
      inside: 'text',
    },
    { as: 'Confirm', props: { open: false, title: 'Sure?', confirmLabel: 'Yes', onConfirm: noop, onCancel: noop } },
  ],
  Popover: [
    { as: 'Popover', props: { title: 'Title', side: 'top', align: 'end', scale: 's' }, inside: 'text' },
    { as: 'Popover', props: { id: 'mine', 'aria-label': 'Name', tone: 'b', class: 'mine' }, inside: 'text' },
    { as: 'Popover', slots: { trigger: { as: 'Button', gives: true, inside: 'Open' } }, inside: 'text' },
  ],
  Menu: [
    { as: 'Menu', props: { id: 'mine', side: 'top', align: 'end', scale: 's', class: 'mine' }, inside: 'text' },
    { as: 'Menu', slots: { trigger: { as: 'Button', gives: true, inside: 'Open' } }, inside: 'text' },
  ],
  MenuItem: [
    {
      as: 'MenuItem',
      props: { danger: true, note: 'Note', end: 'F1', onclick: noop },
      slots: { icon: ICON },
      inside: 'Text',
    },
    { as: 'MenuItem', props: { disabled: true, class: 'mine' }, inside: 'Text' },
  ],
  MenuCheck: [{ as: 'MenuCheck', props: { checked: true, note: 'Note' }, inside: 'Text' }],
  MenuRadio: [{ as: 'MenuRadio', props: { checked: false, end: 'End' }, inside: 'Text' }],
  MenuGroup: [{ as: 'MenuGroup', props: { label: 'Label', class: 'mine' }, inside: 'text' }],
  Disclosure: [
    {
      as: 'Disclosure',
      props: { title: 'Title', note: 'Note', defaultOpen: true, look: 'cards' },
      slots: { icon: ICON },
      inside: 'text',
    },
    { as: 'Disclosure', props: { title: 'Title', open: false, tone: 'b', scale: 's' }, inside: 'text' },
  ],
  Tooltip: [
    {
      as: 'Tooltip',
      props: { text: 'Tip', side: 'top', tone: 'b', class: 'mine' },
      inside: { as: 'Button', gives: true, inside: 'Go' },
    },
    { as: 'Tooltip', props: { text: 'Tip', label: true }, inside: { as: 'Button', gives: true, inside: 'Go' } },
  ],
  Notifications: [{ as: 'Notifications', props: { place: 'top' }, inside: 'text' }],
  Tabs: [
    { as: 'Tabs', props: { label: 'Tabs', items: TABS } },
    {
      as: 'Tabs',
      props: { label: 'Tabs', items: TABS, defaultSelected: 'x', vertical: true, look: 'line', scale: 's' },
    },
  ],
  Progress: [
    { as: 'Progress', props: { label: 'Done', value: 50, locale: 'en', kind: 'error', scale: 's', class: 'mine' } },
    { as: 'Progress', props: { id: 'mine', label: 'Done', value: null, waiting: 'Wait', locale: 'en' } },
    { as: 'Progress', props: { label: 'Done', value: 5 } },
  ],
  Ring: [
    { as: 'Ring', props: { label: 'Done', value: 3, max: 4, format: (n: number) => `${n}`, style: { color: 'red' } } },
    { as: 'Ring', props: { label: 'Done', value: null, kind: 'done' } },
  ],
  List: [
    { as: 'List', props: { look: 'cards', scale: 's', empty: 'None' }, inside: { as: 'ListRow', inside: 'Text' } },
    { as: 'List', props: { 'aria-label': 'Rooms' } },
  ],
  ListRow: [
    {
      as: 'ListRow',
      props: { href: '#x', current: true, note: 'Note', end: 'End' },
      slots: { icon: ICON },
      inside: 'Text',
    },
    { as: 'ListRow', props: { onclick: noop, disabled: true, class: 'mine' }, inside: 'Text' },
    { as: 'ListRow', props: { current: true, id: 'mine' }, inside: 'Text' },
  ],
  ListTask: [{ as: 'ListTask', props: { defaultChecked: true, note: 'Note', end: 'End', name: 'x' }, inside: 'Text' }],
  Bars: [
    { as: 'Bars', props: { label: 'Bars', data: DATA, class: 'mine' } },
    { as: 'Bars', props: { label: 'Bars', data: DATA, look: 'rows', max: 10, scale: 's' } },
  ],
  Donut: [
    {
      as: 'Donut',
      props: { label: 'Donut', data: DATA, center: { value: '11', label: 'all' }, selected: 1, locale: 'en' },
    },
    { as: 'Donut', props: { label: 'Donut', data: DATA, look: 'pie', legend: false, scale: 's' } },
    { as: 'Donut', props: { label: 'Donut', data: [], empty: 'None' } },
  ],
  Badge: [
    { as: 'Badge', props: { kind: 'done', look: 'soft', tone: 'b', scale: 's' }, inside: 'Text' },
    { as: 'Badge', props: { kind: 'info', tone: 'b', dot: false }, inside: 'Text' },
    { as: 'Badge', inside: '3' },
  ],
  Dot: [{ as: 'Dot', props: { label: 'Fine', kind: 'done', scale: 's' } }],
  Kbd: [{ as: 'Kbd', props: { class: 'mine' }, inside: 'K' }],
  Chip: [
    { as: 'Chip', props: { tone: 'b', scale: 's' }, slots: { icon: ICON }, inside: 'Text' },
    { as: 'Chip', props: { pressed: true, disabled: true, onclick: noop }, inside: 'Text' },
    { as: 'Chip', props: { onRemove: noop, removeLabel: 'Remove' }, inside: 'Text' },
  ],
  Avatar: [
    { as: 'Avatar', props: { name: 'Ann Mary Lee', square: true, tone: 'b', scale: 's' } },
    { as: 'Avatar', props: { initials: 'X', src: 'x.png' } },
    { as: 'Avatar', slots: { icon: ICON } },
  ],
  Card: [
    {
      as: 'Card',
      props: { title: 'Title', note: 'Note', actions: 'Do', footer: 'Foot', level: 4, tone: 'b' },
      inside: 'Text',
    },
    { as: 'Card', props: { as: 'section', look: 'line', actions: 'Do' } },
    { as: 'Card', props: { href: '#x', current: true, title: 'Title', footer: 'Foot', scale: 's' }, inside: 'Text' },
    { as: 'Card', props: { onclick: noop, pressed: false, note: 'Note' }, inside: 'Text' },
  ],
  Header: [
    { as: 'Header', props: { title: 'Title', note: 'Note', actions: 'Do', level: 1, class: 'mine' } },
    { as: 'Header', props: { title: 'Title' } },
  ],
  Divider: [
    { as: 'Divider' },
    { as: 'Divider', props: { vertical: true, class: 'mine' } },
    { as: 'Divider', props: { label: 'or' } },
  ],
  Stat: [
    {
      as: 'Stat',
      props: { caption: 'Caption', value: '5', delta: '12%', trend: 'down', kind: 'error', scale: 's' },
      slots: { icon: ICON },
    },
    { as: 'Stat', props: { caption: 'Caption', value: '5', delta: 'same' } },
  ],
  Loading: [
    { as: 'Loading', props: { label: 'Loading' } },
    { as: 'Loading', props: { label: 'Loading' }, inside: { as: 'Skeleton', props: { shape: 'circle' } } },
  ],
  Skeleton: [{ as: 'Skeleton', props: { scale: 's', class: 'mine' } }],
  Spinner: [
    { as: 'Spinner', props: { label: 'Wait' } },
    { as: 'Spinner', props: { label: 'Wait', hideLabel: true, scale: 's' } },
  ],
  Empty: [
    { as: 'Empty', props: { title: 'None', level: 3, actions: 'Do' }, slots: { icon: ICON }, inside: 'Text' },
    { as: 'Empty', props: { title: 'None' } },
  ],
  Notice: [
    { as: 'Notice', props: { kind: 'error', title: 'Title', actions: 'Do', tone: 'b' }, inside: 'Text' },
    { as: 'Notice', props: { word: 'Word' }, inside: 'Text' },
  ],
};

let print: Awaited<ReturnType<typeof printBoth>>;
beforeAll(async () => {
  print = await printBoth();
}, 60000);

test('the exports are those of the React package', () => {
  const source = readFileSync(new URL('../../react/src/client.ts', import.meta.url), 'utf8');
  const names = [...source.matchAll(/export \{([^}]+)\}/g)].flatMap(([, all]) =>
    all!.split(',').map((one) => one.trim()),
  );
  expect(Object.keys(kit).sort()).toEqual([...names.filter(Boolean), 'Theme'].sort());
  expect(Object.keys(PIECES).sort()).toEqual(
    Object.keys(kit)
      .filter((name) => /^[A-Z]/.test(name))
      .sort(),
  );
});

test.each(Object.entries(PIECES))('%s prints the markup of React', (_, pieces) => {
  for (const piece of pieces) {
    const { react, svelte } = print(piece);
    expect(svelte).toBe(react);
  }
});
