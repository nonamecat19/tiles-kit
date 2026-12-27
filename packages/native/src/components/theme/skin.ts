import { resolveTheme } from '@tiles-kit/themes';
import type {
  Inputs,
  Look,
  Mode,
  Paint,
  ResolvedBox,
  ResolvedColor,
  ResolvedControls,
  ResolvedDrop,
  ResolvedLayer,
  ResolvedSkin,
  ResolvedTheme,
  ResolvedWall,
  StatusKind,
  ThemeDefinition,
  ThemeLayer,
  Tone,
} from '@tiles-kit/themes';
import { colorOf } from './color';

export type Layers = readonly ResolvedLayer[];
export type Drops = readonly ResolvedDrop[];
export type StatusColors = Readonly<Record<StatusKind, { fill: string; on: string }>>;

export interface Skin {
  ink: string;
  muted: string;
  on: string;
  hot: string;
  onHot: string;
  numInk: string;
  status: StatusColors;
  body: Layers;
  small: Layers;
  bodyAlt: Layers | null;
  rim: Layers;
  shadow: Drops;
  conic: Layers | null;
  moving: { body: Layers | null; rim: Layers | null; shadow: Drops | null };
  pad: number;
  press: ResolvedSkin['press'];
  tint: Layers;
  plate: Layers | null;
  thumb: Layers | null;
  field: { fill: Layers | null; ink: string | null; shadow: readonly ResolvedBox[] | null };
  button: { r: number | null; on: string; onHot: string };
  controls: ResolvedControls;
}

export interface ThemeValues {
  name: string;
  mode: Mode;
  inputs: Inputs;
  wall: ResolvedWall;
  type: ResolvedTheme['type'];
  page: { ground: string; ink: string; pick: string; shadow: Drops; moving: { shadow: Drops | null } };
  plain: Skin;
  tones: Readonly<Record<Tone, Skin>>;
  tile: Skin;
  guest: Skin;
  guests: Readonly<Record<Tone, Skin>>;
}

const TONES: readonly Tone[] = ['a', 'b', 'c', 'd'];

function eachLook<T extends ThemeLayer>(layer: T, change: (look: Look) => Look): T {
  const out: Record<string, unknown> = { ...(layer as object) };
  for (const key of ['common', 'tile', 'guest'] as const) if (layer[key]) out[key] = change(layer[key]);
  for (const key of ['tones', 'guestTones'] as const)
    if (layer[key])
      out[key] = Object.fromEntries(Object.entries(layer[key]).map(([tone, look]) => [tone, look && change(look)]));
  return out as T;
}

const changed = (theme: ThemeDefinition, change: (look: Look) => Look): ThemeDefinition => ({
  ...eachLook(theme, change),
  dark: theme.dark && eachLook(theme.dark, change),
});

const orNone = (paint: Paint | null | undefined): Paint | undefined => (paint === null ? [] : paint);

const paints = ({ controls, ...look }: Look): Look => ({
  ...look,
  bodyAlt: controls?.tint,
  rim: orNone(controls?.thumb?.fill),
  moving: { body: controls?.plate, rim: controls?.field?.fill },
  controls: {
    ...controls,
    thumb: { ...controls?.thumb, shadow: controls?.field?.shadow === null ? [] : controls?.field?.shadow },
  },
});

const inks = ({ controls, ...look }: Look): Look => ({
  ...look,
  rim: orNone(look.onInk),
  bodyAlt: controls?.field?.ink,
  moving: { body: controls?.button?.onInk, rim: controls?.button?.onHot },
  controls,
});

const PAINTED = ['body', 'bodyAlt', 'rim', 'shadow', 'moving'] as const;

function unpainted(look: Look): Look {
  const out: Record<string, unknown> = { ...look, press: { ...look.press, shadow: undefined } };
  for (const key of PAINTED) delete out[key];
  return out as Look;
}

type Keep = 'painted' | 'unpainted' | 'nothing';

const toneless = (
  { tones: _tones, guest, guestTones: _guests, tile, ...layer }: ThemeLayer,
  keep: Keep,
): ThemeLayer => ({
  ...layer,
  tile: keep === 'painted' ? tile : keep === 'unpainted' && tile ? unpainted(tile) : undefined,
  tones: undefined,
  guest: keep === 'painted' ? guest : undefined,
  guestTones: undefined,
});

function bare(theme: ThemeDefinition, keep: Keep): ThemeDefinition {
  const { common, page, dark } = theme;
  const ink = common.ink ?? page.ink;
  const night = common.ink ?? dark?.page?.ink ?? page.ink;
  return {
    ...theme,
    ...toneless(theme, keep),
    page,
    common: { ...common, ink },
    dark: { ...toneless(dark ?? {}, keep), common: { ...dark?.common, ink: dark?.common?.ink ?? night } },
  };
}

type Parts = Record<'main' | 'paints' | 'inks', ResolvedSkin>;

function skinOf({ main, paints: paint, inks: color }: Parts, inputs: Inputs, ground: ResolvedColor): Skin {
  const ink = colorOf(main.ink, inputs);
  const text = (value: ResolvedColor) => colorOf(value, inputs, ink);
  const single = (layers: Layers | null) => {
    const fill = layers?.[0]?.paint;
    return fill?.type === 'solid' ? text(fill.color) : null;
  };
  const on = text(main.onInk ?? ground);
  const onHot = text(main.onHot);
  const status = (kind: StatusKind) => ({ fill: text(main.status[kind].fill), on: text(main.status[kind].on) });
  const conic = main.body.some((layer) => layer.paint.type === 'conic');
  const body = (conic && main.moving.body) || main.body;
  return {
    ink,
    muted: text(main.muted),
    on,
    hot: text(main.hot),
    onHot,
    numInk: text(main.numInk),
    status: { done: status('done'), warning: status('warning'), error: status('error') },
    body,
    small: color.rim.length ? color.rim : body,
    bodyAlt: main.bodyAlt,
    rim: main.rim,
    shadow: main.shadow,
    conic: conic ? main.body : null,
    moving: main.moving,
    pad: main.pad,
    press: main.press,
    tint: paint.bodyAlt ?? [{ paint: { type: 'solid', color: { ink: 0.05 } } }],
    plate: paint.moving.body,
    thumb: paint.rim.length ? paint.rim : null,
    field: {
      fill: paint.moving.rim,
      ink: single(color.bodyAlt),
      shadow: paint.controls.thumb.shadow.length ? paint.controls.thumb.shadow : null,
    },
    button: {
      r: main.controls.button.r,
      on: single(color.moving.body) ?? on,
      onHot: single(color.moving.rim) ?? onHot,
    },
    controls: main.controls,
  };
}

function compute(theme: ThemeDefinition, mode: Mode): ThemeValues {
  const variants = (from: ThemeDefinition) => ({
    main: resolveTheme(from, mode),
    paints: resolveTheme(changed(from, paints), mode),
    inks: resolveTheme(changed(from, inks), mode),
  });
  const untoned = (keep: Keep) => {
    try {
      return variants(bare(theme, keep));
    } catch {
      return variants(bare(theme, 'nothing'));
    }
  };
  const toned = variants(theme);
  const painted = untoned('painted');
  const { name, wall, type, page, hue } = toned.main;
  const inputs: Inputs = { mx: 0, my: 0, hue };
  const skin = (from: typeof toned, tone: Tone, place: 'tile' | 'guest' = 'tile') =>
    skinOf(
      {
        main: from.main.tones[tone][place],
        paints: from.paints.tones[tone][place],
        inks: from.inks.tones[tone][place],
      },
      inputs,
      page.ground,
    );
  const each = (place: 'tile' | 'guest') =>
    Object.fromEntries(TONES.map((tone) => [tone, skin(toned, tone, place)])) as Record<Tone, Skin>;
  return {
    name,
    mode,
    inputs,
    wall,
    type,
    page: {
      ground: colorOf(page.ground, inputs),
      ink: colorOf(page.ink, inputs),
      pick: colorOf(page.pick, inputs),
      shadow: page.shadow,
      moving: page.moving,
    },
    plain: skin(untoned('unpainted'), 'a'),
    tones: each('tile'),
    tile: skin(painted, 'a'),
    guest: skin(painted, 'a', 'guest'),
    guests: each('guest'),
  };
}

const known = new WeakMap<ThemeDefinition, Partial<Record<Mode, ThemeValues>>>();

export function themeValues(theme: ThemeDefinition, mode: Mode): ThemeValues {
  const modes = known.get(theme) ?? {};
  known.set(theme, modes);
  return (modes[mode] ??= compute(theme, mode));
}
