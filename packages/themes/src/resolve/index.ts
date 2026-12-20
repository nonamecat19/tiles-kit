import { assertName, themeError } from '../css';
import type { Mode, ThemeDefinition, ThemePlace, Tone } from '../theme/types';
import type { ResolvedColor, ResolvedLayer, ResolvedSkin, ResolvedTheme } from './types';
import { envsOf, pathOf } from './vars';
import type { Env, Report } from './vars';

export { pathOf };

const reader = (env: Env, place: ThemePlace, report: Report) => ({
  get<T>(token: string): T {
    if (!env.has(token)) report(place, token, 'must be set');
    return env.get(token) as T;
  },
  maybe: <T>(token: string): T | null => (env.get(token) as T | undefined) ?? null,
});

const solid = (color: ResolvedColor): ResolvedLayer[] => [{ paint: { type: 'solid', color } }];

function skin(env: Env, place: ThemePlace, report: Report): ResolvedSkin {
  const { get, maybe } = reader(env, place, report);
  const ink = get<ResolvedColor>('--tk-ink');
  const orInk = (token: string): ResolvedColor => {
    const color = maybe<ResolvedColor>(token);
    return color === null || (typeof color === 'object' && 'ink' in color && color.ink === 1) ? ink : color;
  };
  const shadow = maybe<ResolvedSkin['shadow']>('--tk-shadow') ?? [];
  return {
    body: maybe('--tk-body') ?? [],
    bodyAlt: maybe('--tk-body-alt'),
    rim: maybe('--tk-rim') ?? [],
    shadow,
    moving: {
      body: maybe('--tk-move-body'),
      rim: maybe('--tk-move-rim'),
      shadow: maybe('--tk-move-shadow'),
    },
    ink,
    muted: orInk('--tk-mu'),
    onInk: maybe('--tk-on') ?? get('--tk-ground'),
    hot: get('--tk-hot'),
    onHot: get('--tk-onhot'),
    numInk: orInk('--tk-num-ink'),
    status: {
      done: { fill: get('--tk-done'), on: get('--tk-ondone') },
      warning: { fill: get('--tk-warning'), on: get('--tk-onwarning') },
      error: { fill: get('--tk-error'), on: get('--tk-onerror') },
    },
    pad: get('--tk-pad'),
    press: {
      tile: get('--tk-press-tile'),
      content: get('--tk-press-content'),
      seconds: get('--tk-press-time'),
      shadow: maybe('--tk-press-shadow') ?? shadow,
    },
    controls: {
      track: {
        fill: get('--tk-track'),
        height: get('--tk-track-h'),
        r: maybe('--tk-track-r'),
        rangeHeight: maybe('--tk-range-h') ?? get('--tk-track-h'),
      },
      thumb: {
        fill: maybe('--tk-thumb') ?? solid(get('--tk-onhot')),
        w: get('--tk-thumb-w'),
        h: get('--tk-thumb-h'),
        r: get('--tk-thumb-r'),
        x: get('--tk-thumb-x'),
        y: get('--tk-thumb-y'),
        shadow: get('--tk-thumb-shadow'),
      },
      check: {
        shown: get('--tk-check-display'),
        fill: get('--tk-check'),
        on: get('--tk-check-on'),
        r: get('--tk-check-r'),
        line: get('--tk-check-line'),
        shadow: get('--tk-check-shadow'),
      },
      bar: {
        fill: get('--tk-bar'),
        hot: maybe('--tk-bar-hot') ?? solid(get('--tk-hot')),
        r: get('--tk-bar-r'),
        shadow: get('--tk-bar-shadow'),
      },
      button: { r: maybe('--tk-button-r') },
      wave: { r: get('--tk-wave-r') },
    },
  };
}

export function resolveWith(theme: ThemeDefinition, mode: Mode, report: Report): ResolvedTheme {
  const { root, at } = envsOf(theme, mode, report);
  const { get, maybe } = reader(root, { kind: 'root', mode }, report);
  const tone = (name: Tone) => ({
    tile: skin(at(name, false), { kind: 'tones', mode, tone: name }, report),
    guest: skin(at(name, true), { kind: 'guestTones', mode, tone: name }, report),
  });
  return {
    name: theme.name,
    mode,
    hue: get('--tk-hue'),
    wall: {
      gap: get('--tk-gap'),
      r: get('--tk-r'),
      corner: get('--tk-corner'),
      joint: get('--tk-joint'),
      nest: get('--tk-nest'),
      inset: get('--tk-inset'),
      seat: get('--tk-seat'),
      stiff: get('--tk-stiff'),
      damp: get('--tk-damp'),
      stretch: get('--tk-stretch'),
      stagger: get('--tk-stagger'),
      travel: get('--tk-travel'),
      quant: get('--tk-quant'),
      tilt: get('--tk-tilt'),
      ring: get('--tk-ring'),
      aspect: get('--tk-aspect'),
    },
    page: {
      ground: get('--tk-ground'),
      ink: get('--tk-ink0'),
      pick: get('--tk-pick'),
      shadow: get('--tk-wall-shadow'),
      moving: { shadow: maybe('--tk-move-wall-shadow') },
    },
    type: {
      font: get('--tk-font'),
      size: get('--tk-font-size'),
      weight: get('--tk-font-weight'),
      num: {
        font: get('--tk-num'),
        weight: get('--tk-num-weight'),
        space: get('--tk-num-space'),
        scale: get('--tk-num-scale'),
      },
    },
    tones: { a: tone('a'), b: tone('b'), c: tone('c'), d: tone('d') },
  };
}

export function resolveTheme(theme: ThemeDefinition, mode: Mode = 'light'): ResolvedTheme {
  assertName(theme);
  const faults: Error[] = [];
  const resolved = resolveWith(theme, mode, (place, token, message) => {
    faults.push(themeError(theme, place, `${pathOf(token)} ${message}`));
  });
  if (faults[0]) throw faults[0];
  return resolved;
}
