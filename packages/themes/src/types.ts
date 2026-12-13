export type Tone = 'a' | 'b' | 'c' | 'd';
export type Mode = 'light' | 'dark';

export type WallToken =
  | '--tk-gap'
  | '--tk-r'
  | '--tk-corner'
  | '--tk-joint'
  | '--tk-nest'
  | '--tk-inset'
  | '--tk-seat'
  | '--tk-stiff'
  | '--tk-damp'
  | '--tk-stretch'
  | '--tk-stagger'
  | '--tk-travel'
  | '--tk-quant'
  | '--tk-tilt'
  | '--tk-ring'
  | '--tk-aspect';
export type PageToken =
  '--tk-ground' | '--tk-ink0' | '--tk-pick' | '--tk-wall-shadow' | '--tk-move-wall-shadow' | '--tk-hue';
export type TypeToken =
  | '--tk-font'
  | '--tk-font-size'
  | '--tk-font-weight'
  | '--tk-num'
  | '--tk-num-weight'
  | '--tk-num-space'
  | '--tk-num-scale'
  | '--tk-num-ink';
export type TileToken =
  | '--tk-body'
  | '--tk-body-alt'
  | '--tk-rim'
  | '--tk-shadow'
  | '--tk-move-body'
  | '--tk-move-rim'
  | '--tk-move-shadow'
  | '--tk-light'
  | '--tk-ink'
  | '--tk-mu'
  | '--tk-on'
  | '--tk-hot'
  | '--tk-onhot'
  | '--tk-pad'
  | '--tk-press-tile'
  | '--tk-press-content'
  | '--tk-press-shadow'
  | '--tk-press-time';
export type ControlToken =
  | '--tk-track'
  | '--tk-track-h'
  | '--tk-track-r'
  | '--tk-range-h'
  | '--tk-thumb'
  | '--tk-thumb-w'
  | '--tk-thumb-h'
  | '--tk-thumb-r'
  | '--tk-thumb-x'
  | '--tk-thumb-y'
  | '--tk-thumb-shadow'
  | '--tk-check'
  | '--tk-check-on'
  | '--tk-check-r'
  | '--tk-check-line'
  | '--tk-check-shadow'
  | '--tk-check-display'
  | '--tk-field'
  | '--tk-field-ink'
  | '--tk-field-shadow'
  | '--tk-tint'
  | '--tk-plate'
  | '--tk-button-on'
  | '--tk-button-onhot'
  | '--tk-button-r'
  | '--tk-wave-r'
  | '--tk-bar'
  | '--tk-bar-hot'
  | '--tk-bar-r'
  | '--tk-bar-shadow';
export type Token = WallToken | PageToken | TypeToken | TileToken | ControlToken;

export type Vars = Partial<Record<Token, string>> & { [custom: `--tk-${string}`]: string };

export interface Layer {
  vars?: Vars;
  tile?: Vars;
  tones?: Partial<Record<Tone, Vars>>;
  guest?: Vars;
  guestTones?: Partial<Record<Tone, Vars>>;
}

export interface Preset extends Layer {
  name: string;
  label?: string;
  dark?: Layer;
}

export type Overrides = Partial<Preset>;

export interface Live {
  base: number;
  pct?: number;
  mx?: number;
  my?: number;
  hue?: number;
}
export type Num = number | Live;
export type PointerNum = Num | { pointer: 'x' | 'y'; rest: Num };

export interface Oklch {
  oklch: [l: Num, c: Num, h: Num, alpha: number];
}
export interface InkAlpha {
  ink: number;
}
export type Color = string | Oklch | InkAlpha;

export interface Stop {
  color: Color;
  at: Num;
}

export interface LinearFill {
  type: 'linear';
  angle: Num;
  stops: Stop[];
  repeat: boolean;
}
export interface RadialFill {
  type: 'radial';
  shape: 'circle' | 'ellipse';
  size: 'farthest-corner' | [Num, Num];
  at: [PointerNum, PointerNum];
  stops: Stop[];
  repeat: boolean;
}
export interface ConicFill {
  type: 'conic';
  from: Num;
  at: [PointerNum, PointerNum];
  stops: Stop[];
  repeat: boolean;
}
export interface SolidFill {
  type: 'solid';
  color: Color;
}
export type Paint = SolidFill | LinearFill | RadialFill | ConicFill;

export interface FillLayer {
  paint: Paint;
  position?: [Num, Num];
  size?: [Num, Num];
  tiled?: boolean;
}

export interface DropShadow {
  dx: Num;
  dy: Num;
  blur: number;
  color: Color;
}
export interface BoxShadow extends DropShadow {
  spread: number;
  inset: boolean;
}

export interface WallSettings {
  gap: number;
  r: number;
  corner: 'round' | 'squircle' | 'bevel';
  joint: 'equal' | 'gap' | number;
  nest: 'cut' | 'inset' | 'plain';
  inset: number;
  seat: 'concentric' | 'round';
  stiff: number;
  damp: number;
  stretch: number;
  stagger: number;
  travel: 'glide' | 'lift' | 'fold';
  quant: number;
  tilt: number;
  ring: number;
  aspect: number;
}

export interface Typography {
  font: string[];
  size: number;
  weight: number;
  num: { font: string[]; weight: number; space: number; scale: number };
}

export interface Controls {
  track: { fill: FillLayer[]; height: number; r: number | null; rangeHeight: number };
  thumb: { fill: FillLayer[]; w: number; h: number; r: number; x: number; y: number; shadow: BoxShadow[] };
  check: { shown: boolean; fill: FillLayer[]; on: FillLayer[]; r: Num; line: number; shadow: BoxShadow[] };
  bar: { fill: FillLayer[]; hot: FillLayer[]; r: number; shadow: BoxShadow[] };
  buttonR: number | null;
  waveR: number;
}

export interface MotionSkin {
  body: FillLayer[] | null;
  rim: FillLayer[] | null;
  shadow: DropShadow[] | null;
}

export interface Skin {
  body: FillLayer[];
  bodyAlt: FillLayer[] | null;
  rim: FillLayer[];
  shadow: DropShadow[];
  move: MotionSkin;
  ink: Color;
  mu: Color;
  on: Color;
  hot: Color;
  onhot: Color;
  numInk: Color;
  pad: number;
  press: { tile: number; content: number; seconds: number; shadow: DropShadow[] };
  controls: Controls;
}

export interface ResolvedTheme {
  name: string;
  mode: Mode;
  hue: number;
  wall: WallSettings;
  page: { ground: Color; ink: Color; pick: Color; shadow: DropShadow[]; moveShadow: DropShadow[] | null };
  type: Typography;
  tones: Record<Tone, { tile: Skin; guest: Skin }>;
}
