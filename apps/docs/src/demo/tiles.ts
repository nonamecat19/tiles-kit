import type { Corner, Size, TileSize } from '@tiles-kit/core';
import type { Tone } from '@tiles-kit/themes';

export type DemoTileId =
  | 'clock'
  | 'date'
  | 'mail'
  | 'new'
  | 'sky'
  | 'music'
  | 'play'
  | 'cpu'
  | 'tasks'
  | 'add'
  | 'theme'
  | 'build'
  | 'vol'
  | 'edit';

export interface DemoTile {
  id: DemoTileId;
  label: string;
  size: TileSize;
  plain: TileSize;
  tone: Tone;
  cut?: Size & { corner: Corner };
  slot?: DemoTileId;
  content: string;
}

export interface TileContext {
  themeLabel: string;
  dark: boolean;
  volume: number;
}

const icon = (path: string, solid = false) =>
  `<svg class="ic${solid ? ' solid' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

const num = (text: string, w: number, h: number, more = '') =>
  `<span class="n"${more} style="font-size:calc(min(${w}cqw,${h}cqh)*var(--tk-num-scale,1))${text === '14:05' ? ';margin-left:-.04em' : ''}">${text}</span>`;

export const PAUSE = 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z';
export const PLAY = 'M8 5v14l11-7z';
export const WAVE_LENGTH = 36;
export const WAVE_START = 16;
const PLUS = 'M12 5v14M5 12h14';

const wave = Array.from({ length: WAVE_LENGTH }, (_, i) => {
  const height = 18 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31 + 1)) * 82;
  return `<i${i < WAVE_START ? ' class="past"' : ''} style="height:${height}%"></i>`;
}).join('');

const TASKS: readonly [string, boolean][] = [
  ['Ship release 0.1', true],
  ['Describe theme tokens', false],
  ['Check contrast', false],
  ['Reply to Marta', false],
];

const tasks = TASKS.map(
  ([text, done]) =>
    `<button type="button" class="bare" data-task aria-pressed="${done}"><i class="bx"></i><span>${text}</span></button>`,
).join('');

const bars = [62, 84, 70, 100, 58, 46, 52].map((h) => `<i style="height:${h}%"></i>`).join('');

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function demoTiles(context: TileContext): DemoTile[] {
  const { themeLabel, dark, volume } = context;
  return [
    {
      id: 'clock',
      label: 'Clock',
      size: { w: 6, h: 3, upTo: { 4: { w: 4, h: 3 } } },
      plain: { w: 6, h: 3, upTo: { 4: { w: 4, h: 3 }, 6: { w: 4, h: 3 }, 8: { w: 5, h: 3 } } },
      cut: { corner: 'br', w: 2, h: 1 },
      tone: 'a',
      content: `<div data-in>${num('14:05', 33, 66)}<span class="by-cut">Wednesday, Kyiv</span></div>`,
    },
    {
      id: 'date',
      label: 'Date',
      size: { w: 2, h: 1 },
      plain: { w: 3, h: 1, upTo: { 4: { w: 4, h: 1 }, 6: { w: 2, h: 1 }, 8: { w: 3, h: 1 } } },
      slot: 'clock',
      tone: 'b',
      content: '<button type="button" data-in class="c big">December 23</button>',
    },
    {
      id: 'mail',
      label: 'Mail',
      size: { w: 2, h: 3 },
      plain: { w: 2, h: 3, upTo: { 4: { w: 3, h: 2 }, 6: { w: 2, h: 2 }, 8: { w: 2, h: 2 } } },
      cut: { corner: 'br', w: 1, h: 1 },
      tone: 'b',
      content: `<div data-in class="top gap">${num('7', 58, 40)}<span>new<br>messages</span></div>`,
    },
    {
      id: 'new',
      label: 'Write a message',
      size: { w: 1, h: 1 },
      plain: { w: 1, h: 2 },
      slot: 'mail',
      tone: 'a',
      content: `<button type="button" data-in class="c" aria-label="Write a message">${icon(PLUS)}</button>`,
    },
    {
      id: 'sky',
      label: 'Weather',
      size: { w: 4, h: 3, upTo: { 6: { w: 4, h: 2 } } },
      plain: { w: 4, h: 2 },
      tone: 'c',
      content: `<div data-in><div class="ro">${num('−3°', 30, 44)}<span class="rt">light snow<br><span class="mu">wind 4 m/s</span></span></div><div class="ro"><span>Thu −1°</span><span>Fri 0°</span><span>Sat 2°</span><span>Sun −4°</span></div></div>`,
    },
    {
      id: 'music',
      label: 'Music',
      size: { w: 5, h: 2, upTo: { 8: { w: 4, h: 2 } } },
      plain: { w: 5, h: 2, upTo: { 4: { w: 3, h: 2 }, 6: { w: 6, h: 2 }, 8: { w: 3, h: 2 } } },
      cut: { corner: 'br', w: 1, h: 1 },
      tone: 'd',
      content: `<div data-in><div><div class="tt">Night Train</div><div class="mu" style="margin-top:4px">Quiet Quarter</div></div><div class="wv" aria-hidden="true">${wave}</div></div>`,
    },
    {
      id: 'play',
      label: 'Playback',
      size: { w: 1, h: 1 },
      plain: { w: 1, h: 2 },
      slot: 'music',
      tone: 'a',
      content: `<button type="button" data-in class="c" data-do="play" aria-label="Pause">${icon(PAUSE, true)}</button>`,
    },
    {
      id: 'cpu',
      label: 'Server',
      size: { w: 3, h: 2, upTo: { 8: { w: 2, h: 2 } } },
      plain: { w: 2, h: 2, upTo: { 4: { w: 4, h: 2 }, 6: { w: 2, h: 3 }, 8: { w: 3, h: 3 } } },
      tone: 'c',
      content: `<div data-in>${num('38%', 36, 52)}<span class="ro"><span>server</span><span class="mu w-only">8 cores</span></span></div>`,
    },
    {
      id: 'tasks',
      label: 'Tasks',
      size: { w: 4, h: 3 },
      plain: { w: 3, h: 3, upTo: { 4: { w: 3, h: 3 }, 6: { w: 3, h: 3 }, 8: { w: 4, h: 3 } } },
      cut: { corner: 'br', w: 1, h: 1 },
      tone: 'd',
      content: `<div data-in class="top"><div class="tt" style="margin-bottom:10px">4 tasks</div>${tasks}</div>`,
    },
    {
      id: 'add',
      label: 'New task',
      size: { w: 1, h: 1 },
      plain: { w: 1, h: 1, upTo: { 4: { w: 1, h: 3 }, 6: { w: 1, h: 3 }, 8: { w: 1, h: 3 } } },
      slot: 'tasks',
      tone: 'c',
      content: `<button type="button" data-in class="c" aria-label="New task">${icon(PLUS)}</button>`,
    },
    {
      id: 'theme',
      label: 'Theme',
      size: { w: 3, h: 2, upTo: { 4: { w: 4, h: 2 } } },
      plain: { w: 4, h: 2, upTo: { 4: { w: 4, h: 2 }, 6: { w: 3, h: 2 }, 8: { w: 3, h: 2 } } },
      tone: 'b',
      content: `<div data-in data-free><span>theme<br><span class="n name" data-out="theme">${escape(themeLabel)}</span></span><div class="th" role="group" aria-label="Theme"><button type="button" data-do="prev" aria-label="Previous theme">${icon('m14 6-6 6 6 6')}</button><button type="button" data-do="next" aria-label="Next theme">${icon('m10 6 6 6-6 6')}</button><button type="button" data-do="mode" aria-pressed="${dark}" aria-label="Dark version">${icon('M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z')}</button></div></div>`,
    },
    {
      id: 'build',
      label: 'Build',
      size: { w: 5, h: 3, upTo: { 8: { w: 4, h: 3 } } },
      plain: { w: 5, h: 3, upTo: { 4: { w: 4, h: 3 }, 6: { w: 6, h: 3 }, 8: { w: 5, h: 3 } } },
      tone: 'a',
      content: `<div data-in><div class="ro">${num('2:14', 22, 34)}<span class="rt">minutes,<br>average build</span></div><div class="bars" aria-hidden="true">${bars}</div></div>`,
    },
    {
      id: 'vol',
      label: 'Volume',
      size: { w: 4, h: 2 },
      plain: { w: 3, h: 2, upTo: { 4: { w: 4, h: 2 }, 6: { w: 3, h: 2 }, 8: { w: 8, h: 2 } } },
      tone: 'c',
      content: `<div data-in><div class="ro"><span>volume</span>${num(String(volume), 17, 36, ' data-out="volume"')}</div><input class="rg" data-do="volume" aria-label="Volume" type="range" min="8" max="100" value="${volume}" style="--v:${volume}%"></div>`,
    },
    {
      id: 'edit',
      label: 'Editing',
      size: { w: 3, h: 1, upTo: { 4: { w: 4, h: 1 } } },
      plain: { w: 4, h: 1, upTo: { 4: { w: 4, h: 1 }, 6: { w: 6, h: 1 }, 8: { w: 3, h: 1 } } },
      tone: 'c',
      content:
        '<button type="button" data-in data-free class="c big" data-do="edit" aria-pressed="false">Edit wall</button>',
    },
  ];
}

export const DEMO_TILES: readonly DemoTileId[] = [
  'clock',
  'date',
  'mail',
  'new',
  'sky',
  'music',
  'play',
  'cpu',
  'tasks',
  'add',
  'theme',
  'build',
  'vol',
  'edit',
];
export const PREVIEW_TILES: readonly DemoTileId[] = ['clock', 'date', 'mail', 'new', 'sky', 'music', 'play', 'vol'];
