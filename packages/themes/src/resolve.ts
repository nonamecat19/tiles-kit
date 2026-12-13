import { BASE, WALL_DEFAULTS } from './defaults';
import {
  isLive,
  parseBoxShadows,
  parseColor,
  parseDropShadows,
  parseFill,
  parseFixed,
  parseFonts,
  parseNum,
} from './parse';
import type { Color, Layer, Mode, Preset, ResolvedTheme, Skin, Tone, Vars } from './types';

type Env = Record<string, string>;

const TONES: Tone[] = ['a', 'b', 'c', 'd'];

function substitute(text: string, look: (name: string) => string | undefined): string {
  let out = '';
  let i = 0;
  for (;;) {
    const start = text.indexOf('var(', i);
    if (start < 0) return out + text.slice(i);
    let depth = 0;
    let end = start + 3;
    do {
      if (text[end] === '(') depth++;
      if (text[end] === ')') depth--;
      end++;
    } while (depth && end < text.length);
    const body = text.slice(start + 4, end - 1);
    const comma = body.indexOf(',');
    const name = (comma < 0 ? body : body.slice(0, comma)).trim();
    out += text.slice(i, start);
    if (isLive(name)) out += `var(${name}${comma < 0 ? '' : body.slice(comma)})`;
    else {
      const value = look(name) ?? (comma < 0 ? undefined : substitute(body.slice(comma + 1).trim(), look));
      if (value === undefined) throw new Error(`tiles-kit: variable ${name} is not defined`);
      out += value;
    }
    i = end;
  }
}

function compute(own: Vars, parent: Env): Env {
  const env: Env = { ...parent };
  const done = new Set<string>();
  const busy = new Set<string>();
  const look = (name: string): string | undefined => {
    const raw = (own as Env)[name];
    if (raw === undefined) return parent[name];
    if (done.has(name)) return env[name];
    if (busy.has(name)) throw new Error(`tiles-kit: variable ${name} refers to itself`);
    if (raw.trim() === 'initial') {
      delete env[name];
      done.add(name);
      return undefined;
    }
    busy.add(name);
    env[name] = substitute(raw, look);
    done.add(name);
    return env[name];
  };
  for (const name of Object.keys(own)) look(name);
  return env;
}

const layers = (preset: Preset, mode: Mode): Layer[] =>
  mode === 'dark' && preset.dark ? [preset, preset.dark] : [preset];

function tileVars(preset: Preset, mode: Mode, tone: Tone, guest: boolean): Vars {
  const out: Vars = {};
  for (const l of layers(preset, mode)) {
    Object.assign(out, l.tile, l.tones?.[tone]);
    if (guest) Object.assign(out, l.guest, l.guestTones?.[tone]);
  }
  return out;
}

function reader(env: Env) {
  const must = (name: string): string => {
    const v = env[name];
    if (v === undefined) throw new Error(`tiles-kit: theme must set ${name}`);
    return v;
  };
  const read = <T>(name: string, parse: (text: string) => T): T => {
    const text = must(name);
    try {
      return parse(text);
    } catch (e) {
      throw new Error(`${(e as Error).message} in ${name}`);
    }
  };
  const maybe = <T>(name: string, parse: (text: string) => T): T | null =>
    env[name] === undefined ? null : read(name, parse);
  const oneOf = <T extends string>(name: string, allowed: readonly T[]): T => {
    const v = must(name) as T;
    if (!allowed.includes(v)) throw new Error(`tiles-kit: ${name} must be one of ${allowed.join(', ')}, got "${v}"`);
    return v;
  };
  return { read, maybe, oneOf };
}

function skin(env: Env): Skin {
  const { read, maybe, oneOf } = reader(env);
  const fixed = (name: string) => read(name, parseFixed);
  const ink = read('--tk-ink', parseColor);
  const hot = read('--tk-hot', parseColor);
  const onhot = read('--tk-onhot', parseColor);
  const own = (name: string): Color => {
    const c = maybe(name, parseColor);
    return c === null || (typeof c === 'object' && 'ink' in c && c.ink === 1) ? ink : c;
  };
  const shadow = maybe('--tk-shadow', parseDropShadows) ?? [];
  const solid = (color: Color) => [{ paint: { type: 'solid' as const, color } }];
  const trackH = fixed('--tk-track-h');
  return {
    body: maybe('--tk-body', parseFill) ?? [],
    bodyAlt: maybe('--tk-body-alt', parseFill),
    rim: maybe('--tk-rim', parseFill) ?? [],
    shadow,
    move: {
      body: maybe('--tk-move-body', parseFill),
      rim: maybe('--tk-move-rim', parseFill),
      shadow: maybe('--tk-move-shadow', parseDropShadows),
    },
    ink,
    mu: own('--tk-mu'),
    on: maybe('--tk-on', parseColor) ?? read('--tk-ground', parseColor),
    hot,
    onhot,
    numInk: own('--tk-num-ink'),
    pad: fixed('--tk-pad'),
    press: {
      tile: fixed('--tk-press-tile'),
      content: fixed('--tk-press-content'),
      seconds: fixed('--tk-press-time'),
      shadow: maybe('--tk-press-shadow', parseDropShadows) ?? shadow,
    },
    controls: {
      track: {
        fill: read('--tk-track', parseFill),
        height: trackH,
        r: maybe('--tk-track-r', parseFixed),
        rangeHeight: maybe('--tk-range-h', parseFixed) ?? trackH,
      },
      thumb: {
        fill: maybe('--tk-thumb', parseFill) ?? solid(onhot),
        w: fixed('--tk-thumb-w'),
        h: fixed('--tk-thumb-h'),
        r: fixed('--tk-thumb-r'),
        x: fixed('--tk-thumb-x'),
        y: fixed('--tk-thumb-y'),
        shadow: read('--tk-thumb-shadow', parseBoxShadows),
      },
      check: {
        shown: oneOf('--tk-check-display', ['block', 'none']) === 'block',
        fill: read('--tk-check', parseFill),
        on: read('--tk-check-on', parseFill),
        r: read('--tk-check-r', parseNum),
        line: fixed('--tk-check-line'),
        shadow: read('--tk-check-shadow', parseBoxShadows),
      },
      bar: {
        fill: read('--tk-bar', parseFill),
        hot: maybe('--tk-bar-hot', parseFill) ?? solid(hot),
        r: fixed('--tk-bar-r'),
        shadow: read('--tk-bar-shadow', parseBoxShadows),
      },
      buttonR: maybe('--tk-button-r', parseFixed),
      waveR: fixed('--tk-wave-r'),
    },
  };
}

export function resolveTheme(preset: Preset, mode: Mode = 'light'): ResolvedTheme {
  const vars: Vars = { ...WALL_DEFAULTS, ...BASE };
  for (const l of layers(preset, mode)) Object.assign(vars, l.vars);
  const env = compute(vars, {});
  const { read, maybe, oneOf } = reader(env);
  const fixed = (name: string) => read(name, parseFixed);
  const tones = {} as ResolvedTheme['tones'];
  for (const tone of TONES) {
    const at = (guest: boolean) => {
      try {
        return skin(compute(tileVars(preset, mode, tone, guest), env));
      } catch (e) {
        throw new Error(
          `${(e as Error).message} (theme "${preset.name}", ${mode}, tone ${tone}${guest ? ', guest' : ''})`,
        );
      }
    };
    tones[tone] = { tile: at(false), guest: at(true) };
  }
  return {
    name: preset.name,
    mode,
    hue: fixed('--tk-hue'),
    wall: {
      gap: fixed('--tk-gap'),
      r: fixed('--tk-r'),
      corner: oneOf('--tk-corner', ['round', 'squircle', 'bevel']),
      joint: read('--tk-joint', (t) => (t === 'equal' || t === 'gap' ? t : parseFixed(t))),
      nest: oneOf('--tk-nest', ['cut', 'inset', 'plain']),
      inset: fixed('--tk-inset'),
      seat: oneOf('--tk-seat', ['concentric', 'round']),
      stiff: fixed('--tk-stiff'),
      damp: fixed('--tk-damp'),
      stretch: fixed('--tk-stretch'),
      stagger: fixed('--tk-stagger'),
      travel: oneOf('--tk-travel', ['glide', 'lift', 'fold']),
      quant: fixed('--tk-quant'),
      tilt: fixed('--tk-tilt'),
      ring: fixed('--tk-ring'),
      aspect: fixed('--tk-aspect'),
    },
    page: {
      ground: read('--tk-ground', parseColor),
      ink: read('--tk-ink0', parseColor),
      pick: read('--tk-pick', parseColor),
      shadow: read('--tk-wall-shadow', parseDropShadows),
      moveShadow: maybe('--tk-move-wall-shadow', parseDropShadows),
    },
    type: {
      font: read('--tk-font', parseFonts),
      size: fixed('--tk-font-size'),
      weight: fixed('--tk-font-weight'),
      num: {
        font: read('--tk-num', parseFonts),
        weight: fixed('--tk-num-weight'),
        space: fixed('--tk-num-space'),
        scale: fixed('--tk-num-scale'),
      },
    },
    tones,
  };
}
