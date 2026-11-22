import type { Layer, Overrides, Preset, Tone, Vars } from './types';

const join = (a: Vars | undefined, b: Vars | undefined): Vars | undefined => (a || b ? { ...a, ...b } : undefined);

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
  const out: Preset = { name: overrides.name ?? base.name, ...joinLayer(base, overrides) };
  const label = overrides.label ?? base.label;
  if (label !== undefined) out.label = label;
  if (base.dark || overrides.dark) out.dark = joinLayer(base.dark ?? {}, overrides.dark ?? {});
  return out;
}
