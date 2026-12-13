import type { Layer, Overrides, Preset, Tone, Vars } from './types';

const MOTION: Readonly<Record<string, string>> = {
  '--tk-body': '--tk-move-body',
  '--tk-body-alt': '--tk-move-body',
  '--tk-rim': '--tk-move-rim',
  '--tk-shadow': '--tk-move-shadow',
  '--tk-wall-shadow': '--tk-move-wall-shadow',
};

export const motionOf = (token: string): string | undefined => MOTION[token];

const join = (a: Vars | undefined, b: Vars | undefined): Vars | undefined => (a || b ? { ...a, ...b } : undefined);

const blocks = (l: Layer): Vars[] =>
  [l.vars, l.tile, l.guest, ...Object.values(l.tones ?? {}), ...Object.values(l.guestTones ?? {})].filter(
    (vars): vars is Vars => vars !== undefined,
  );

function settle(layer: Layer, inherited: ReadonlySet<string>): Layer {
  const reset = (vars: Vars): Vars => {
    const moves = Object.keys(vars)
      .map(motionOf)
      .filter((name): name is string => name !== undefined && inherited.has(name) && !(name in vars));
    return moves.length ? { ...vars, ...Object.fromEntries(moves.map((name) => [name, 'initial'])) } : vars;
  };
  const toned = (tones: Layer['tones']): Layer['tones'] =>
    tones && Object.fromEntries(Object.entries(tones).map(([tone, vars]) => [tone, reset(vars)]));
  const out: Layer = { ...layer };
  for (const kind of ['vars', 'tile', 'guest'] as const) if (layer[kind]) out[kind] = reset(layer[kind]);
  for (const kind of ['tones', 'guestTones'] as const) if (layer[kind]) out[kind] = toned(layer[kind])!;
  return out;
}

function joinTones(a: Layer['tones'], b: Layer['tones']): Layer['tones'] {
  if (!a || !b) return a ?? b;
  const out = { ...a };
  for (const tone of Object.keys(b) as Tone[]) out[tone] = join(a[tone], b[tone])!;
  return out;
}

function joinLayer(a: Layer, b: Layer): Layer {
  const parts = {
    vars: join(a.vars, b.vars),
    tile: join(a.tile, b.tile),
    tones: joinTones(a.tones, b.tones),
    guest: join(a.guest, b.guest),
    guestTones: joinTones(a.guestTones, b.guestTones),
  };
  return Object.fromEntries(Object.entries(parts).filter(([, v]) => v !== undefined));
}

export function extendTheme(base: Preset, overrides: Overrides): Preset {
  const inherited = new Set([base, base.dark ?? {}].flatMap(blocks).flatMap(Object.keys));
  const light = settle(overrides, inherited);
  const out: Preset = { name: overrides.name ?? base.name, ...joinLayer(base, light) };
  const label = overrides.label ?? base.label;
  if (label !== undefined) out.label = label;
  if (base.dark || overrides.dark) out.dark = joinLayer(base.dark ?? {}, settle(overrides.dark ?? {}, inherited));
  return out;
}
