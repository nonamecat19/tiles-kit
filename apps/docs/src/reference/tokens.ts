import { THEME_FIELDS, presets, themeDefaults, themeRules } from '@tiles-kit/themes';
import type { ThemeDefinition, ThemeField, ThemeLayer, ThemeName, ThemePlace, ThemeRule } from '@tiles-kit/themes';

export type Token = ThemeField['token'];

export interface TokenInfo {
  about: string;
  unit: string;
  fallback?: string;
}

type Group = Readonly<Record<Token, TokenInfo>>;

const PAINT = 'CSS background: a color, a gradient or several layers';
const COLOR = 'color';
const PX = 'px';

export const WALL_TOKENS: Group = {
  '--tk-gap': { about: 'Gap between tiles.', unit: PX },
  '--tk-r': { about: 'Radius of a tile’s outer corner. At most half a cell.', unit: PX },
  '--tk-corner': { about: 'Corner shape: arc, squircle or bevel.', unit: '`round`, `squircle`, `bevel`' },
  '--tk-joint': {
    about:
      'Radius of a corner that has a neighbor. `equal` uses the same radius as the outer corner, `gap` equals the gap.',
    unit: '`equal`, `gap` or px',
  },
  '--tk-nest': {
    about: 'How a guest tile sits: in a cut, on top of the host, or as an ordinary tile in the grid.',
    unit: '`cut`, `inset`, `plain`',
  },
  '--tk-inset': {
    about: 'Distance from a guest tile to the host’s edges. Works only with `--tk-nest: inset`.',
    unit: PX,
  },
  '--tk-seat': {
    about:
      'Guest corners: sharing a center with the host’s corner, or fully round. Works only with `--tk-nest: inset`.',
    unit: '`concentric`, `round`',
  },
  '--tk-stiff': { about: 'Spring stiffness. A larger number means faster motion.', unit: 'number' },
  '--tk-damp': {
    about: 'Spring damping. `1` stops the motion without oscillation, smaller numbers add bounce.',
    unit: 'number from 0 to 1',
  },
  '--tk-stretch': {
    about: 'How far the leading edge of a tile runs ahead of the trailing one. `0` turns stretch off.',
    unit: 'number from 0 to 1',
  },
  '--tk-stagger': { about: 'Delay per cell from the top left corner during a rearrangement.', unit: 'ms, no unit' },
  '--tk-travel': {
    about: 'How a tile gets to its new place: it glides, shrinks slightly at speed, or folds up and unfolds there.',
    unit: '`glide`, `lift`, `fold`',
  },
  '--tk-quant': { about: 'Step in which edges move. `0` gives smooth motion.', unit: PX },
  '--tk-tilt': { about: 'Tile tilt toward the pointer. `0` turns tilt off.', unit: 'degrees, no unit' },
  '--tk-ring': { about: 'Width of the rim painted by `--tk-rim`.', unit: PX },
  '--tk-aspect': { about: 'Cell height relative to its width.', unit: 'number' },
};

export const PAGE_TOKENS: Group = {
  '--tk-ground': { about: 'Page color behind the wall.', unit: COLOR, fallback: 'the theme must set it' },
  '--tk-ink0': { about: 'Text color on the page, outside tiles.', unit: COLOR, fallback: 'the theme must set it' },
  '--tk-pick': {
    about: 'Color of the selected tile and the resize grip in edit mode.',
    unit: COLOR,
    fallback: 'the theme must set it',
  },
  '--tk-wall-shadow': {
    about: 'One shadow for the whole wall. It does not fall on neighboring tiles.',
    unit: 'chain of `drop-shadow()`',
  },
  '--tk-move-wall-shadow': {
    about: 'Shadow of the whole wall while any tile moves.',
    unit: 'chain of `drop-shadow()`',
    fallback: '`--tk-wall-shadow`',
  },
  '--tk-hue': { about: 'Hue from which a theme can compute its colors.', unit: 'degrees, no unit' },
};

export const TYPE_TOKENS: Group = {
  '--tk-font': { about: 'Text font.', unit: 'font list' },
  '--tk-font-size': { about: 'Text size.', unit: PX },
  '--tk-font-weight': { about: 'Text weight.', unit: 'number' },
  '--tk-num': { about: 'Font of large numbers.', unit: 'font list' },
  '--tk-num-weight': { about: 'Weight of large numbers.', unit: 'number' },
  '--tk-num-space': { about: 'Letter spacing in large numbers.', unit: 'em' },
  '--tk-num-scale': {
    about: 'Size multiplier for large numbers. Needed because fonts differ in width.',
    unit: 'number',
  },
  '--tk-num-ink': { about: 'Color of large numbers.', unit: COLOR },
};

export const TILE_TOKENS: Group = {
  '--tk-body': { about: 'Tile body.', unit: PAINT, fallback: 'none' },
  '--tk-body-alt': {
    about: 'Body of every third tile in the markup. Makes neighbors of the same tone differ.',
    unit: PAINT,
    fallback: '`--tk-body`',
  },
  '--tk-rim': { about: 'Rim along the tile outline. `--tk-ring` sets its width.', unit: PAINT, fallback: 'none' },
  '--tk-shadow': { about: 'Tile shadow. Cast by the cut shape.', unit: 'chain of `drop-shadow()`', fallback: 'none' },
  '--tk-move-body': {
    about: 'Body of a tile while it moves. Replaces `--tk-body-alt` too.',
    unit: PAINT,
    fallback: '`--tk-body-alt` or `--tk-body`',
  },
  '--tk-move-rim': { about: 'Rim of a tile while it moves.', unit: PAINT, fallback: '`--tk-rim`' },
  '--tk-move-shadow': {
    about: 'Shadow of a tile while it moves.',
    unit: 'chain of `drop-shadow()`',
    fallback: '`--tk-shadow`',
  },
  '--tk-light': {
    about:
      '`1` makes the core write `--tk-px` and `--tk-py` on the tile. Needed only when your own CSS reads them: the core finds them in the body, rim and shadow by itself.',
    unit: '`1`',
    fallback: 'off',
  },
  '--tk-ink': { about: 'Text color in a tile.', unit: COLOR, fallback: 'the theme must set it' },
  '--tk-mu': { about: 'Color of muted text.', unit: COLOR, fallback: '`--tk-ink`' },
  '--tk-on': {
    about: 'Text color on a button that is on. The button itself has the `--tk-ink` color.',
    unit: COLOR,
    fallback: '`--tk-ground`',
  },
  '--tk-hot': {
    about: 'Accent: the filled part of a slider, the last bar.',
    unit: COLOR,
    fallback: 'the theme must set it',
  },
  '--tk-onhot': { about: 'Color on top of the accent.', unit: COLOR, fallback: 'the theme must set it' },
  '--tk-done': { about: 'Fill that means “done”. A theme keeps it green.', unit: COLOR },
  '--tk-ondone': { about: 'Text and icons on the “done” fill.', unit: COLOR },
  '--tk-warning': { about: 'Fill that means “warning”. A theme keeps it amber.', unit: COLOR },
  '--tk-onwarning': { about: 'Text and icons on the “warning” fill.', unit: COLOR },
  '--tk-error': { about: 'Fill that means “error”. A theme keeps it red.', unit: COLOR },
  '--tk-onerror': { about: 'Text and icons on the “error” fill.', unit: COLOR },
  '--tk-pad': { about: 'Padding between the content and the tile edges.', unit: PX },
  '--tk-press-tile': { about: 'How far a button tile goes down when pressed.', unit: PX },
  '--tk-press-content': { about: 'How far the content of a button tile goes down.', unit: PX },
  '--tk-press-shadow': {
    about: 'Shadow of a pressed tile.',
    unit: 'chain of `drop-shadow()`',
    fallback: '`--tk-shadow`',
  },
  '--tk-press-time': { about: 'Duration of the press.', unit: 's' },
};

export const CONTROL_TOKENS: Group = {
  '--tk-track': { about: 'The unfilled part of the slider track.', unit: PAINT },
  '--tk-track-h': { about: 'Track height.', unit: PX },
  '--tk-track-r': { about: 'Track radius.', unit: PX, fallback: 'inner tile radius' },
  '--tk-range-h': {
    about: 'Height of the whole slider, that is, of the hit area.',
    unit: PX,
    fallback: '`--tk-track-h`',
  },
  '--tk-thumb': { about: 'Slider thumb.', unit: PAINT, fallback: '`--tk-onhot`' },
  '--tk-thumb-w': { about: 'Thumb width.', unit: PX },
  '--tk-thumb-h': { about: 'Thumb height.', unit: PX },
  '--tk-thumb-r': { about: 'Thumb radius.', unit: PX },
  '--tk-thumb-x': { about: 'Horizontal thumb offset.', unit: PX },
  '--tk-thumb-y': { about: 'Vertical thumb offset from the middle of the track.', unit: PX },
  '--tk-thumb-shadow': { about: 'Thumb shadow.', unit: '`box-shadow`' },
  '--tk-check': { about: 'Task check mark, off.', unit: PAINT },
  '--tk-check-on': { about: 'Task check mark, on.', unit: PAINT },
  '--tk-check-r': { about: 'Check mark radius.', unit: 'px or %' },
  '--tk-check-line': { about: 'Width of the line around the check mark.', unit: PX },
  '--tk-check-shadow': { about: 'Check mark shadow.', unit: '`box-shadow`' },
  '--tk-check-display': { about: 'Whether to show the check mark.', unit: '`block`, `none`' },
  '--tk-button-on': {
    about: 'Text color on a solid or pressed button.',
    unit: COLOR,
    fallback: '`--tk-on`, then `--tk-ground`',
  },
  '--tk-button-onhot': { about: 'Text color on an accent button.', unit: COLOR, fallback: '`--tk-onhot`' },
  '--tk-tint': {
    about: 'Quiet fill of soft buttons, inputs and other controls.',
    unit: PAINT,
    fallback: '5–7% of the text color',
  },
  '--tk-plate': {
    about: 'Solid patch behind the values of sliders, progress bars and charts, for tiles with a pattern.',
    unit: PAINT,
    fallback: 'none',
  },
  '--tk-field': { about: 'Body of an input.', unit: PAINT, fallback: '`--tk-tint`, then 7% of the text color' },
  '--tk-field-ink': { about: 'Text and outline color of an input.', unit: COLOR, fallback: '`--tk-ink`' },
  '--tk-field-shadow': { about: 'Input shadow, usually an inner one.', unit: '`box-shadow`', fallback: 'none' },
  '--tk-button-r': {
    about: 'Radius of small buttons in a tile.',
    unit: PX,
    fallback: 'inner tile radius, at most 22px',
  },
  '--tk-wave-r': { about: 'Radius of the sound wave strokes.', unit: PX },
  '--tk-bar': { about: 'Chart bars.', unit: PAINT },
  '--tk-bar-hot': { about: 'The last bar.', unit: PAINT, fallback: '`--tk-hot`' },
  '--tk-bar-r': { about: 'Bar radius.', unit: PX },
  '--tk-bar-shadow': { about: 'Bar shadow.', unit: '`box-shadow`' },
};

export const GROUPS = [
  {
    id: 'wall',
    title: 'Wall',
    about: 'The engine reads these variables from the wall. After changing them through `style`, call `refresh()`.',
    tokens: WALL_TOKENS,
  },
  { id: 'page', title: 'Page', about: 'They work on the element with `data-theme`.', tokens: PAGE_TOKENS },
  {
    id: 'type',
    title: 'Type',
    about: 'A theme names its fonts but does not load them. The app loads the font files.',
    tokens: TYPE_TOKENS,
  },
  {
    id: 'tile',
    title: 'Tile',
    about: 'Can be set for all tiles, for a tone, for guests, or for guests of one tone.',
    tokens: TILE_TOKENS,
  },
  {
    id: 'control',
    title: 'Controls',
    about: 'Slider, check mark, buttons, inputs, bars and wave.',
    tokens: CONTROL_TOKENS,
  },
] as const;

export const ALL_TOKENS: Group = {
  ...WALL_TOKENS,
  ...PAGE_TOKENS,
  ...TYPE_TOKENS,
  ...TILE_TOKENS,
  ...CONTROL_TOKENS,
};

export const isToken = (name: string): name is Token => name in ALL_TOKENS;

export const THEME_NAMES = Object.keys(presets) as readonly ThemeName[];

export const FIELDS: ReadonlyMap<string, ThemeField> = new Map(THEME_FIELDS.map((field) => [field.token, field]));

const ON_TILES = /^(?!(wall|page|type)\.)/;

export const pathOf = (token: Token): string => {
  const path = FIELDS.get(token)?.path ?? '';
  return path.replace(ON_TILES, path && 'common.');
};

export const CORE_TOKENS: readonly (readonly [string, string, string])[] = [
  ['--tk-R', 'wall', 'Radius after it is limited by the cell size.'],
  ['--tk-G', 'wall', 'Gap used to compute the layout.'],
  ['--tk-w', 'tile', 'Tile width in cells.'],
  ['--tk-h', 'tile', 'Tile height in cells.'],
  ['--tk-r-in', 'tile', 'Inner radius: `--tk-R` minus `--tk-pad`.'],
  ['--tk-path', 'tile', 'Tile outline for `clip-path`.'],
  ['--tk-ring-path', 'tile', 'Rim outline for `clip-path`.'],
  ['--tk-px', 'tile', 'Pointer relative to the tile, horizontally. Only on tiles that use it.'],
  ['--tk-py', 'tile', 'Pointer relative to the tile, vertically. Only on tiles that use it.'],
  ['--tk-windows', 'wall', 'Joint outline of the tiles with `data-mat="window"`.'],
  ['--tk-mx', 'scene', 'Pointer relative to the scene, horizontally, from −1 to 1.'],
  ['--tk-my', 'scene', 'Pointer relative to the scene, vertically, from −1 to 1.'],
  ['--tk-sy', 'scene', 'Scene scroll, px.'],
];

export const layerRules = (layer: ThemeLayer): ThemeRule[] =>
  themeRules({ name: 'layer', ...layer } as ThemeDefinition);

const DEFAULTS = layerRules(themeDefaults)[0]!.vars;

export const defaultOf = (token: string): string | undefined => DEFAULTS[token];

export interface Placement {
  dark: boolean;
  where: string;
  vars: Readonly<Record<string, string>>;
}

const WHERE = { root: 'theme', tile: 'all tiles', tones: 'tone', guest: 'guests', guestTones: 'guest, tone' } as const;

export const whereOf = (place: ThemePlace): string => `${WHERE[place.kind]}${'tone' in place ? ` ${place.tone}` : ''}`;

export const placements = (theme: ThemeDefinition): Placement[] =>
  themeRules(theme).map(({ place, vars }) => ({ dark: place.mode === 'dark', where: whereOf(place), vars }));

export const setsToken = (theme: ThemeDefinition, token: string): boolean =>
  placements(theme).some(({ vars }) => token in vars);

export const usedBy = (token: string): ThemeDefinition[] =>
  Object.values(presets).filter((theme) => setsToken(theme, token));

export function customTokens(theme: ThemeDefinition): string[] {
  return [...new Set(placements(theme).flatMap(({ vars }) => Object.keys(vars)))].filter((name) => !isToken(name));
}
