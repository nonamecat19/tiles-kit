import type { NotificationKind } from '@tiles-kit/components';

let count = 0;
export const unique = (name: string): string => `${name}-${++count}`;
export const id = (name: string): string => unique(`show-${name}`);
export const icon = (path: string, part = '') =>
  `<svg${part && ` data-part="${part}"`} viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`;
export const PLUS = icon('M12 5v14M5 12h14');
export const SEARCH = icon('M11 4.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13M16 16l4.500 4.500');
const HOME = icon('M4 11l8-7 8 7v9h-6v-6h-4v6H4z');
const CLOCK = icon('M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 8v4l3 2');
const CLOSE = icon('M6 6l12 12M18 6 6 18');

export const row = (caption: string, html: string) =>
  `<div class="show-row" role="group" aria-label="${caption}"><p class="show-cap">${caption}</p><div class="show-items">${html}</div></div>`;
export const button = (text: string, attributes = '') =>
  `<button type="button" data-tk="button" ${attributes}>${text}</button>`;
export const labelled = (label: string, control: (name: string) => string, after = '', tail = '') => {
  const name = id('field');
  return `<div data-tk="field"><label for="${name}">${label}</label>${after}${control(name)}${tail}</div>`;
};
export const input = (label: string, attributes: string, tail = '') =>
  labelled(label, (name) => `<input data-tk="input" id="${name}" autocomplete="off" ${attributes}>`, '', tail);
export const select = (
  label: string,
  attributes: string,
  options = '<option>Kitchen</option><option>Hall</option><option>Garden</option>',
) => labelled(label, (name) => `<select data-tk="select" id="${name}" ${attributes}>${options}</select>`);
export const range = (label: string, attributes: string, marks = '') =>
  labelled(
    label,
    (name) =>
      `<input data-tk="slider" id="${name}" type="range" ${attributes}${marks && ` list="${name}-marks"`}>${marks && `<datalist id="${name}-marks">${marks}</datalist>`}`,
    '<output data-part="value"></output>',
  );
export const choice = (kind: 'checkbox' | 'radio' | 'switch', text: string, attributes = '', hint = '', scale = '') => {
  const box = `<input type="${kind === 'radio' ? 'radio' : 'checkbox'}"${kind === 'switch' ? ' role="switch"' : ''} data-tk="${kind}" ${attributes}>`;
  const words = `<span>${text}</span>${hint && `<span data-part="hint">${hint}</span>`}`;
  return `<label data-tk="choice"${scale && ` data-scale="${scale}"`}>${kind === 'switch' ? words + box : box + words}</label>`;
};
export const group = (legend: string, html: string) =>
  `<fieldset data-tk="choices"><legend>${legend}</legend>${html}</fieldset>`;
export const measure = (label: string, attributes: string) => {
  const name = id('progress');
  return `<div data-tk="measure"><label for="${name}">${label}</label><span data-part="value"></span><progress id="${name}" data-tk="progress" ${attributes}></progress></div>`;
};
export const ring = (label: string, value: number, scale = '') =>
  `<div data-tk="ring" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"${scale && ` data-scale="${scale}"`}><span data-part="value"></span></div>`;
export const tabset = (label: string, attributes = '', disabled = false) => {
  const name = id('tabs');
  const items = [
    ['Size', 'Four columns, three rows.'],
    ['Color', 'Each tile takes one of four tones.'],
    ['Share', 'Anyone with the link can look.'],
  ];
  return `<div data-tk="tabs" ${attributes}><div data-part="list" aria-label="${label}">${items.map(([title], i) => `<button type="button" data-part="tab" aria-controls="${name}-${i}"${disabled && i === 2 ? ' disabled' : ''}>${title}</button>`).join('')}</div>${items.map(([, text], i) => `<div data-part="panel" id="${name}-${i}"><p>${text}</p></div>`).join('')}</div>`;
};
const ICONS: Record<NotificationKind, string> = {
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18"></path><path d="M12 11v5.500M12 7.500v.01',
  done: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18"></path><path d="M8 12.500l2.800 2.800L16 9.500',
  warning: 'M12 3.500 2.500 20h19Z"></path><path d="M12 10v4.500M12 17.200v.01',
  error: 'M8.300 3h7.400L21 8.300v7.400L15.700 21H8.300L3 15.700V8.300Z"></path><path d="M9 9l6 6M15 9l-6 6',
};
export const note = (kind: NotificationKind, word: string, title: string, text: string, tone = '', extra = false) =>
  `<div data-tk="notification" data-kind="${kind}"${tone && ` data-tone="${tone}"`}>${icon(ICONS[kind], 'icon')}<div data-part="content"><p data-part="title"><span data-part="word">${word}: </span>${title}</p><p data-part="text">${text}</p>${extra ? `<div data-part="actions">${button('Undo', 'data-look="line" data-scale="s"')}</div>` : ''}</div>${extra ? button(CLOSE, 'data-part="close" data-look="plain" data-scale="s" data-icon aria-label="Close"') : ''}</div>`;
const body = (name: string, second = '') =>
  `<span data-part="body"><span data-part="name">${name}</span>${second && `<span data-part="note">${second}</span>`}</span>`;
export const rooms = (label: string, attributes = '') =>
  `<ul role="list" data-tk="list" aria-label="${label}" ${attributes}><li><button type="button" data-part="row" aria-current="true">${HOME}${body('Kitchen', 'Four tiles')}<span data-part="end">12 min</span></button></li><li><button type="button" data-part="row">${CLOCK}${body('Hall', 'Two tiles')}<span data-part="end">5 min</span></button></li><li data-part="row">${body('Garden')}</li></ul>`;
export const tasks = `<ul role="list" data-tk="list" aria-label="Tasks">${['Buy grout', 'Measure the wall', 'Order tiles'].map((text, i) => `<li><label data-part="row"><input type="checkbox" data-tk="checkbox"${i ? '' : ' checked'}>${body(text)}</label></li>`).join('')}</ul>`;
export const chart = (label: string, kind: string, scale = '') =>
  `<figure data-tk="bars" data-chart="${kind}"${scale && ` data-scale="${scale}"`}><figcaption>${label}</figcaption></figure>`;
export const tip = (text: string, words: string, attributes = '', look = 'data-look="soft"') => {
  const name = id('tip');
  return `${button(text, `${look} aria-describedby="${name}"`)}<span id="${name}" data-tk="tooltip" popover="manual" ${attributes}>${words}</span>`;
};
export const box = (text: string, look: string, tone: string, scale = '', long = false) => {
  const name = id('dialog');
  return `${button(text, `${look} commandfor="${name}" command="show-modal"`)}<dialog id="${name}" data-tk="dialog" data-tone="${tone}"${scale && ` data-scale="${scale}"`}><form method="dialog" data-part="panel"><h2 data-part="title">Name this wall</h2>${long ? '<p data-part="text">Anyone with the link sees this name. You can change it at any time, and old links keep working.</p>' : ''}${input('Wall name', `name="wall" maxlength="40" placeholder="Kitchen"`, '<p data-part="hint">Up to 40 characters</p>')}<div data-part="actions">${button('Cancel', `data-look="line" commandfor="${name}" command="close" value="cancel"`)}<button data-tk="button" value="save">Save</button></div></form></dialog>`;
};

export const dialogHtml = (
  id: string,
  options: { tone?: string; scale?: string; body?: string; confirm?: string } = {},
) => `<dialog id="${id}" data-tk="dialog" data-tone="${options.tone ?? 'c'}"${options.scale && options.scale !== 'm' ? ` data-scale="${options.scale}"` : ''}>
  <form method="dialog" data-part="panel">
    <h2 data-part="title">Name this wall</h2>
    ${options.body ?? '<p data-part="text">Anyone with the link sees this name.</p>'}
    <div data-part="actions">
      <button type="button" data-tk="button" data-look="line" commandfor="${id}" command="close" value="cancel">Cancel</button>
      <button data-tk="button" value="save">${options.confirm ?? 'Save'}</button>
    </div>
  </form>
</dialog>`;

export const openButton = (id: string, text = 'Name the wall', look = 'data-tone="b"') =>
  `<button type="button" data-tk="button" ${look} commandfor="${id}" command="show-modal">${text}</button>`;

export const NAME_FIELD = `<div data-tk="field">
      <label>Wall name</label>
      <input data-tk="input" name="wall" required maxlength="40" placeholder="Kitchen" autocomplete="off">
      <p data-part="hint">Up to 40 characters</p>
    </div>`;
