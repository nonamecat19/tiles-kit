import { bars, dialog, field, notifications, progress, slider, tabs, textarea, tooltip } from '@tiles-kit/components';
import type { BarsOptions, NotificationKind } from '@tiles-kit/components';

interface Part {
  title: string;
  wide?: boolean;
  html: string;
}

let count = 0;
const id = (name: string) => `show-${name}-${++count}`;
const TONES = ['a', 'b', 'c', 'd'] as const;
const icon = (path: string, part = '') =>
  `<svg${part && ` data-part="${part}"`} viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`;
const PLUS = icon('M12 5v14M5 12h14');
const SEARCH = icon('M11 4.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13M16 16l4.500 4.500');
const HOME = icon('M4 11l8-7 8 7v9h-6v-6h-4v6H4z');
const CLOCK = icon('M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 8v4l3 2');
const CLOSE = icon('M6 6l12 12M18 6 6 18');

const row = (caption: string, html: string) =>
  `<div class="show-row" role="group" aria-label="${caption}"><p class="show-cap">${caption}</p><div class="show-items">${html}</div></div>`;
const button = (text: string, attributes = '') =>
  `<button type="button" data-tk="button" ${attributes}>${text}</button>`;
const labelled = (label: string, control: (name: string) => string, after = '', tail = '') => {
  const name = id('field');
  return `<div data-tk="field"><label for="${name}">${label}</label>${after}${control(name)}${tail}</div>`;
};
const input = (label: string, attributes: string, tail = '') =>
  labelled(label, (name) => `<input data-tk="input" id="${name}" autocomplete="off" ${attributes}>`, '', tail);
const select = (
  label: string,
  attributes: string,
  options = '<option>Kitchen</option><option>Hall</option><option>Garden</option>',
) => labelled(label, (name) => `<select data-tk="select" id="${name}" ${attributes}>${options}</select>`);
const range = (label: string, attributes: string, marks = '') =>
  labelled(
    label,
    (name) =>
      `<input data-tk="slider" id="${name}" type="range" ${attributes}${marks && ` list="${name}-marks"`}>${marks && `<datalist id="${name}-marks">${marks}</datalist>`}`,
    '<output data-part="value"></output>',
  );
const choice = (kind: 'checkbox' | 'radio' | 'switch', text: string, attributes = '', hint = '', scale = '') => {
  const box = `<input type="${kind === 'radio' ? 'radio' : 'checkbox'}"${kind === 'switch' ? ' role="switch"' : ''} data-tk="${kind}" ${attributes}>`;
  const words = `<span>${text}</span>${hint && `<span data-part="hint">${hint}</span>`}`;
  return `<label data-tk="choice"${scale && ` data-scale="${scale}"`}>${kind === 'switch' ? words + box : box + words}</label>`;
};
const group = (legend: string, html: string) =>
  `<fieldset data-tk="choices"><legend>${legend}</legend>${html}</fieldset>`;
const measure = (label: string, attributes: string) => {
  const name = id('progress');
  return `<div data-tk="measure"><label for="${name}">${label}</label><span data-part="value"></span><progress id="${name}" data-tk="progress" ${attributes}></progress></div>`;
};
const ring = (label: string, value: number, scale = '') =>
  `<div data-tk="ring" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"${scale && ` data-scale="${scale}"`}><span data-part="value"></span></div>`;
const tabset = (label: string, attributes = '', disabled = false) => {
  const name = id('tabs');
  const items = [
    ['Size', 'Four columns, three rows.'],
    ['Color', 'Each tile takes one of four tones.'],
    ['Share', 'Anyone with the link can look.'],
  ];
  return `<div data-tk="tabs" ${attributes}><div data-part="list" aria-label="${label}">${items.map(([title], i) => `<button type="button" data-part="tab" aria-controls="${name}-${i}"${disabled && i === 2 ? ' disabled' : ''}>${title}</button>`).join('')}</div>${items.map(([, text], i) => `<div data-part="panel" id="${name}-${i}"><p>${text}</p></div>`).join('')}</div>`;
};
const ICONS: Record<NotificationKind, string> = {
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 11v5.500M12 7.500v.01',
  done: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M8 12.500l2.800 2.800L16 9.500',
  warning: 'M12 3.500 2.500 20h19ZM12 10v4.500M12 17.200v.01',
  error: 'M8.300 3h7.400L21 8.300v7.400L15.700 21H8.300L3 15.700V8.300ZM9 9l6 6M15 9l-6 6',
};
const note = (kind: NotificationKind, word: string, title: string, text: string, tone = '', extra = false) =>
  `<div data-tk="notification" data-kind="${kind}"${tone && ` data-tone="${tone}"`}>${icon(ICONS[kind], 'icon')}<div data-part="content"><p data-part="title"><span data-part="word">${word}: </span>${title}</p><p data-part="text">${text}</p>${extra ? `<div data-part="actions">${button('Undo', 'data-look="line" data-scale="s"')}</div>` : ''}</div>${extra ? button(CLOSE, 'data-part="close" data-look="plain" data-scale="s" data-icon aria-label="Close"') : ''}</div>`;
const body = (name: string, second = '') =>
  `<span data-part="body"><span data-part="name">${name}</span>${second && `<span data-part="note">${second}</span>`}</span>`;
const rooms = (label: string, attributes = '') =>
  `<ul role="list" data-tk="list" aria-label="${label}" ${attributes}><li><button type="button" data-part="row" aria-current="true">${HOME}${body('Kitchen', 'Four tiles')}<span data-part="end">12 min</span></button></li><li><button type="button" data-part="row">${CLOCK}${body('Hall', 'Two tiles')}<span data-part="end">5 min</span></button></li><li data-part="row">${body('Garden')}</li></ul>`;
const tasks = `<ul role="list" data-tk="list" aria-label="Tasks">${['Buy grout', 'Measure the wall', 'Order tiles'].map((text, i) => `<li><label data-part="row"><input type="checkbox" data-tk="checkbox"${i ? '' : ' checked'}>${body(text)}</label></li>`).join('')}</ul>`;
const chart = (label: string, kind: string, scale = '') =>
  `<figure data-tk="bars" data-chart="${kind}"${scale && ` data-scale="${scale}"`}><figcaption>${label}</figcaption></figure>`;
const tip = (text: string, words: string, attributes = '', look = 'data-look="soft"') => {
  const name = id('tip');
  return `${button(text, `${look} aria-describedby="${name}"`)}<span id="${name}" data-tk="tooltip" popover="manual" ${attributes}>${words}</span>`;
};
const box = (text: string, look: string, tone: string, scale = '', long = false) => {
  const name = id('dialog');
  return `${button(text, `${look} commandfor="${name}" command="show-modal"`)}<dialog id="${name}" data-tk="dialog" data-tone="${tone}"${scale && ` data-scale="${scale}"`}><form method="dialog" data-part="panel"><h2 data-part="title">Name this wall</h2>${long ? '<p data-part="text">Anyone with the link sees this name. You can change it at any time, and old links keep working.</p>' : ''}${input('Wall name', `name="wall" maxlength="40" placeholder="Kitchen"`, '<p data-part="hint">Up to 40 characters</p>')}<div data-part="actions">${button('Cancel', `data-look="line" commandfor="${name}" command="close" value="cancel"`)}<button data-tk="button" value="save">Save</button></div></form></dialog>`;
};

const parts = (): Part[] => {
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

const short = (): Part[] => {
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
const CHARTS: Record<string, BarsOptions> = {
  week: { data: week, highlight: 'last' },
  days: { data: week.slice(0, 5), highlight: 'last' },
  rows: { data: week.slice(0, 4), look: 'rows', highlight: 'max' },
  signed: { data: [4, -2, 6, -5, 3].map((value, i) => ({ label: `Q${i + 1}`, value })), grid: true, labels: 'all' },
};

export type Place = 'page' | (typeof TONES)[number];

export interface Sheet {
  readonly element: HTMLElement;
  look(theme: string, mode: string, place?: Place): void;
  destroy(): void;
}

export function sheet(
  theme: string,
  mode: string,
  options: { short?: boolean; place?: Place; heading?: 'h2' | 'h3' } = {},
): Sheet {
  const heading = options.heading ?? 'h2';
  const element = document.createElement('div');
  element.className = 'show-sheet';
  element.innerHTML = (options.short ? short() : parts())
    .map(
      ({ title, wide, html }) =>
        `<section class="show-card" aria-label="${title}"${wide ? ' data-wide' : ''}><${heading}>${title}</${heading}><div class="show-body" data-tk>${html}</div></section>`,
    )
    .join('');
  const look: Sheet['look'] = (name, version, place = (element.dataset['place'] as Place | undefined) ?? 'c') => {
    element.dataset['theme'] = name;
    element.dataset['mode'] = version;
    element.dataset['place'] = place;
    for (const one of element.querySelectorAll<HTMLElement>('.show-body')) {
      if (place === 'page') delete one.dataset['tone'];
      else one.dataset['tone'] = place;
    }
  };
  look(theme, mode, options.place ?? 'c');

  const off = new AbortController();
  let made: { destroy(): void }[] = [];
  const all = <T extends HTMLElement>(query: string) => [...element.querySelectorAll<T>(query)];
  const frame = requestAnimationFrame(() => {
    if (!element.isConnected) return;
    for (const one of all<HTMLInputElement>('[data-mixed]')) one.indeterminate = true;
    const stack = notifications({ root: element });
    made = [
      stack,
      ...all('[data-tk="field"]')
        .filter((e) => e.querySelector('[data-tk="input"],[data-tk="select"]'))
        .map((e) => field(e)),
      ...all<HTMLTextAreaElement>('textarea').map((e) => textarea(e)),
      ...all<HTMLInputElement>('[data-tk="slider"]').map((e) =>
        slider(e, e.dataset['percent'] === undefined ? {} : { format: (v) => `${v} %` }),
      ),
      ...all('[data-tk="tabs"]').map((e) => tabs(e)),
      ...all('[data-tk="tooltip"]').map((e) => tooltip(e)),
      ...all('[data-tk="progress"],[data-tk="ring"]').map((e) => progress(e, { waiting: 'Waiting' })),
      ...all('[data-tk="bars"]').map((e) => bars(e, CHARTS[e.dataset['chart']!]!)),
      ...all<HTMLDialogElement>('dialog').map((e) => dialog(e)),
    ];
    element.addEventListener(
      'click',
      (event) => {
        const target = (event.target as Element).closest<HTMLElement>('button');
        if (!target) return;
        if (target.dataset['toggle'] !== undefined)
          target.setAttribute('aria-pressed', String(target.getAttribute('aria-pressed') !== 'true'));
        if (target.dataset['show'] !== undefined)
          stack.show({
            title: 'Tile removed',
            text: 'The others closed the gap.',
            kind: 'info',
            ...(target.dataset['show'] && { actions: [{ text: 'Undo' }] }),
          });
        if (target.matches('[data-part="row"]'))
          for (const one of target.closest('ul')!.querySelectorAll('button'))
            one.toggleAttribute('aria-current', one === target);
        const current = target.closest('ul')?.querySelector('button[aria-current]');
        current?.setAttribute('aria-current', 'true');
      },
      { signal: off.signal },
    );
    element.dataset['live'] = '';
  });
  return {
    element,
    look,
    destroy() {
      cancelAnimationFrame(frame);
      off.abort();
      for (const one of made.reverse()) one.destroy();
    },
  };
}
