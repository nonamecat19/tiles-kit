import type { BarsOptions } from '@tiles-kit/components';
import { TONES } from '@tiles-kit/themes';
import {
  PLUS,
  SEARCH,
  box,
  button,
  chart,
  choice,
  group,
  id,
  input,
  labelled,
  measure,
  note,
  range,
  ring,
  rooms,
  row,
  select,
  tabset,
  tasks,
  tip,
} from './markup.ts';

export interface Card {
  title: string;
  wide?: boolean;
  html: string;
}

export const cards = (): Card[] => {
  const seam = id('seam');
  const size = id('size');
  return [
    {
      title: 'Button',
      wide: true,
      html:
        row('Tones', TONES.map((tone) => button(`Tone ${tone}`, `data-tone="${tone}"`)).join('')) +
        row(
          'Looks',
          button('Solid') +
            button('Accent', 'data-look="hot"') +
            button('Soft', 'data-look="soft"') +
            button('Outline', 'data-look="line"') +
            button('Plain', 'data-look="plain"'),
        ) +
        row(
          'Sizes',
          ['s', '', 'l']
            .map((scale, i) =>
              button(['Small', 'Medium', 'Large'][i]!, `data-tone="b"${scale && ` data-scale="${scale}"`}`),
            )
            .join('') +
            ['s', '', 'l']
              .map((scale) =>
                button(PLUS, `data-icon aria-label="Add" data-tone="a"${scale && ` data-scale="${scale}"`}`),
              )
              .join(''),
        ) +
        row(
          'States',
          button('Pressed', 'data-look="soft" aria-pressed="true" data-toggle') +
            button('Not pressed', 'data-look="soft" aria-pressed="false" data-toggle') +
            button('<span>Saving</span>', 'aria-busy="true"') +
            button('Disabled', 'disabled') +
            button('Disabled', 'data-tone="b" disabled'),
        ),
    },
    {
      title: 'Input',
      html:
        input('Email', 'type="email" placeholder="ann@example.com"', '<p data-part="hint">We send receipts here</p>') +
        labelled(
          'Search',
          (name) =>
            `<span data-part="box">${SEARCH}<input data-tk="input" id="${name}" type="search" placeholder="Tiles" autocomplete="off">${button('Find', 'data-look="soft"')}</span>`,
        ) +
        labelled(
          'Address',
          (name) =>
            `<span data-part="box"><span data-part="affix">https://</span><input data-tk="input" id="${name}" value="example.com" autocomplete="off"></span>`,
        ) +
        labelled(
          'Password',
          (name) =>
            `<span data-part="box"><input data-tk="input" id="${name}" type="password" value="tilesandwalls" autocomplete="off">${button('Show', 'data-look="plain" data-part="reveal"')}</span>`,
        ),
    },
    {
      title: 'Input sizes and states',
      html:
        input('Small', 'data-scale="s" value="Kitchen"') +
        input('Large', 'data-scale="l" value="Kitchen"') +
        input('Error', 'value="Kitchen!" aria-invalid="true"', '<p data-part="error">Use letters and digits only</p>') +
        input('Read-only', 'value="Kitchen" readonly') +
        input('Disabled', 'value="Kitchen" disabled'),
    },
    {
      title: 'Textarea',
      html:
        labelled(
          'Note',
          (name) =>
            `<textarea data-tk="input" id="${name}" data-rows="3" maxlength="120" placeholder="What is this wall for?"></textarea><p data-part="count"></p>`,
        ) +
        labelled(
          'Small, one row',
          (name) =>
            `<textarea data-tk="input" id="${name}" data-rows="1" data-scale="s">Grows with the text</textarea>`,
        ) +
        labelled(
          'Disabled',
          (name) => `<textarea data-tk="input" id="${name}" data-rows="2" disabled>Nobody can edit this</textarea>`,
        ),
    },
    {
      title: 'Select',
      html:
        select(
          'Room',
          '',
          '<option value="">Choose a room</option><optgroup label="Inside"><option selected>Kitchen</option><option>Hall</option></optgroup><optgroup label="Outside"><option>Garden</option><option disabled>Roof</option></optgroup>',
        ) +
        `<div class="show-pair">${TONES.map((tone) => select(`Tone ${tone}`, `data-tone="${tone}"`)).join('')}</div>` +
        `<div class="show-pair">${select('Small', 'data-scale="s"')}${select('Large', 'data-scale="l"')}</div>` +
        select('Disabled', 'disabled') +
        select(
          'Several',
          'multiple size="4"',
          '<option selected>Kitchen</option><option>Hall</option><option selected>Garden</option><option disabled>Roof</option>',
        ),
    },
    {
      title: 'Checkbox and radio',
      html:
        group(
          'Rooms',
          choice('checkbox', 'Kitchen', 'checked', 'Four tiles') +
            choice('checkbox', 'Hall') +
            choice('checkbox', 'Some of them', 'data-mixed') +
            choice('checkbox', 'Garden, disabled', 'checked disabled'),
        ) +
        group(
          'Seam',
          choice('radio', 'Thin', `name="${seam}" checked`) +
            choice('radio', 'Wide', `name="${seam}"`) +
            choice('radio', 'None, disabled', `name="${seam}" disabled`),
        ) +
        group(
          'Sizes',
          choice('checkbox', 'Small', 'checked', '', 's') + choice('radio', 'Large', `name="${size}" checked`, '', 'l'),
        ) +
        `<fieldset data-tk="choices"><legend>Error</legend>${choice('checkbox', 'I agree', 'aria-invalid="true"')}<p data-part="error">Tick the box to go on</p></fieldset>`,
    },
    {
      title: 'Switch',
      html:
        choice('switch', 'Snap to the grid', 'checked') +
        choice('switch', 'Show the seams', '', 'Lines between the tiles') +
        choice('switch', 'Small', 'checked', '', 's') +
        choice('switch', 'Large', 'checked', '', 'l') +
        choice('switch', 'Disabled, on', 'checked disabled') +
        choice('switch', 'Disabled, off', 'disabled'),
    },
    {
      title: 'Slider',
      html:
        range('Volume', 'value="64" data-percent') +
        range(
          'With marks',
          'min="0" max="4" value="2"',
          '<option value="0">Off</option><option value="1"></option><option value="2">Half</option><option value="3"></option><option value="4">Full</option>',
        ) +
        range('Small', 'value="30" data-scale="s"') +
        range('Large', 'value="80" data-scale="l"') +
        range('Disabled', 'value="45" disabled'),
    },
    {
      title: 'Dialog',
      html:
        row(
          'Sizes',
          box('Small', 'data-look="line"', 'c', 's') +
            box('Medium', 'data-look="line"', 'c') +
            box('Large', 'data-look="line"', 'c', 'l', true),
        ) + row('Tones', TONES.map((tone) => box(`Tone ${tone}`, `data-tone="${tone}"`, tone)).join('')),
    },
    {
      title: 'Tooltip',
      html:
        row(
          'Sides',
          tip('Top', 'Above the button') +
            tip('Bottom', 'Below the button', 'data-side="bottom"') +
            tip('Start', 'Before', 'data-side="start"') +
            tip('End', 'After', 'data-side="end"'),
        ) +
        row(
          'Tones',
          TONES.map((tone) =>
            tip(`Tone ${tone}`, `Painted like tile ${tone}`, `data-tone="${tone}"`, `data-tone="${tone}"`),
          ).join(''),
        ),
    },
    {
      title: 'Tabs',
      html:
        tabset('Filled') +
        tabset('Line', 'data-look="line"') +
        tabset('Vertical, small', 'data-vertical data-scale="s"') +
        tabset('Large, one disabled', 'data-scale="l"', true),
    },
    {
      title: 'Notification',
      html:
        note('info', 'Information', 'New version', 'It is ready to install.') +
        note('done', 'Done', 'Wall saved', 'All tiles are in place.', 'a') +
        note('warning', 'Warning', 'Low on space', 'Two tiles do not fit.', 'b') +
        note('error', 'Error', 'Not saved', 'There is no connection.', 'd', true) +
        row(
          'In the corner',
          button('Show one', 'data-look="line" data-show') +
            button('With an action', 'data-look="line" data-show="action"'),
        ),
    },
    {
      title: 'Progress',
      html:
        measure('Upload', 'max="100" value="64"') +
        measure('Waiting', '') +
        measure('Small', 'max="100" value="30" data-scale="s"') +
        measure('Large', 'max="100" value="85" data-scale="l"') +
        row('Rings', ring('Small ring', 25, 's') + ring('Ring', 72) + ring('Large ring', 90, 'l')),
    },
    {
      title: 'List',
      html:
        row('Lines', rooms('Rooms with lines')) +
        row('Plain, small', rooms('Plain rooms', 'data-look="plain" data-scale="s"')) +
        row('Cards', rooms('Room cards', 'data-look="cards"')) +
        row('Tasks', tasks),
    },
    {
      title: 'Bar chart',
      html: chart('Steps this week', 'week') + chart('Rows', 'rows') + chart('Gains and losses', 'signed'),
    },
  ];
};

export const shortCards = (): Card[] => {
  const seam = id('seam');
  return [
    {
      title: 'Actions',
      html:
        row('Tones', TONES.map((tone) => button(`Tone ${tone}`, `data-tone="${tone}"`)).join('')) +
        row(
          'Looks',
          button('Solid') +
            button('Accent', 'data-look="hot"') +
            button('Soft', 'data-look="soft"') +
            button('Outline', 'data-look="line"') +
            button('Plain', 'data-look="plain"'),
        ) +
        row(
          'Dialog and tooltip',
          box('Open a dialog', 'data-tone="b"', 'c') + tip('Point at me', 'Every theme paints it its own way'),
        ),
    },
    {
      title: 'Fields',
      html:
        input('Email', 'type="email" placeholder="ann@example.com"', '<p data-part="hint">We send receipts here</p>') +
        select('Room', 'data-tone="b"') +
        labelled(
          'Note',
          (name) =>
            `<textarea data-tk="input" id="${name}" data-rows="2" maxlength="120" placeholder="What is this wall for?"></textarea>`,
        ),
    },
    {
      title: 'Choices',
      html:
        choice('checkbox', 'Kitchen', 'checked') +
        choice('checkbox', 'Hall') +
        group('Seam', choice('radio', 'Thin', `name="${seam}" checked`) + choice('radio', 'Wide', `name="${seam}"`)) +
        choice('switch', 'Snap to the grid', 'checked') +
        range('Volume', 'value="64" data-percent'),
    },
    {
      title: 'Content',
      html: tabset('Settings') + rooms('Rooms') + note('done', 'Done', 'Wall saved', 'All tiles are in place.', 'a'),
    },
    {
      title: 'Data',
      html:
        measure('Upload', 'max="100" value="64"') +
        `<div class="show-items">${ring('Backup', 72)}${ring('Small ring', 25, 's')}</div>` +
        chart('Steps this week', 'days', 's'),
    },
  ];
};

const week = [6200, 8100, 4300, 9804, 7200, 3100, 6900].map((value, i) => ({
  label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]!,
  value,
}));
export const CHARTS: Record<string, BarsOptions> = {
  week: { data: week, highlight: 'last' },
  days: { data: week.slice(0, 5), highlight: 'last' },
  rows: { data: week.slice(0, 4), look: 'rows', highlight: 'max' },
  signed: { data: [4, -2, 6, -5, 3].map((value, i) => ({ label: `Q${i + 1}`, value })), grid: true, labels: 'all' },
};
