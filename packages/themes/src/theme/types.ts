export type Tone = 'a' | 'b' | 'c' | 'd';
export type Mode = 'light' | 'dark';

export type Percent = `${number}%`;
export interface Live {
  readonly base?: number | undefined;
  readonly pct?: number | undefined;
  readonly mx?: number | undefined;
  readonly my?: number | undefined;
  readonly hue?: number | undefined;
}
export type Num = number | Percent | Live;
export interface Pointer {
  readonly pointer: 'x' | 'y';
  readonly rest: Num;
}
export type Color =
  | string
  | { readonly oklch: readonly [l: number | Live, c: number | Live, h: number | Live, alpha?: number] }
  | { readonly ink: number };
export type Stop = Color | readonly [color: Color, at?: Num, to?: Num];

export interface LinearGradient {
  readonly type: 'linear';
  readonly angle?: number | Live | undefined;
  readonly stops: readonly Stop[];
  readonly repeat?: boolean | undefined;
}
export interface RadialGradient {
  readonly type: 'radial';
  readonly shape?: 'circle' | 'ellipse' | undefined;
  readonly size?: readonly [x: Num, y?: Num] | undefined;
  readonly at?: readonly [x: Num | Pointer, y: Num | Pointer] | undefined;
  readonly stops: readonly Stop[];
  readonly repeat?: boolean | undefined;
}
export interface ConicGradient {
  readonly type: 'conic';
  readonly from?: number | Live | undefined;
  readonly at?: readonly [x: Num | Pointer, y: Num | Pointer] | undefined;
  readonly stops: readonly Stop[];
  readonly repeat?: boolean | undefined;
}
export type Gradient = LinearGradient | RadialGradient | ConicGradient;
export interface PlacedLayer {
  readonly paint: Color | Gradient;
  readonly position?: readonly [x: Num, y: Num] | undefined;
  readonly size?: readonly [w: Num, h: Num] | undefined;
  readonly tiled?: boolean | undefined;
}
export type PaintLayer = Color | Gradient | PlacedLayer;
export type Paint = PaintLayer | readonly PaintLayer[];

export interface DropShadow {
  readonly dx?: Num | undefined;
  readonly dy?: Num | undefined;
  readonly blur?: number | undefined;
  readonly color: Color;
}
export interface BoxShadow extends DropShadow {
  readonly spread?: number | undefined;
  readonly inset?: boolean | undefined;
}

export interface WallLook {
  readonly gap?: number | undefined;
  readonly r?: number | undefined;
  readonly corner?: 'round' | 'squircle' | 'bevel' | undefined;
  readonly joint?: 'equal' | 'gap' | number | undefined;
  readonly nest?: 'cut' | 'inset' | 'plain' | undefined;
  readonly inset?: number | undefined;
  readonly seat?: 'concentric' | 'round' | undefined;
  readonly stiff?: number | undefined;
  readonly damp?: number | undefined;
  readonly stretch?: number | undefined;
  readonly stagger?: number | undefined;
  readonly travel?: 'glide' | 'lift' | 'fold' | undefined;
  readonly quant?: number | undefined;
  readonly tilt?: number | undefined;
  readonly ring?: number | undefined;
  readonly aspect?: number | undefined;
}
export interface PageLook {
  readonly ground?: Color | undefined;
  readonly ink?: Color | undefined;
  readonly pick?: Color | undefined;
  readonly hue?: number | undefined;
  readonly shadow?: readonly DropShadow[] | undefined;
  readonly moving?: { readonly shadow?: readonly DropShadow[] | null | undefined } | undefined;
}
export interface TypeLook {
  readonly font?: readonly string[] | undefined;
  readonly size?: number | undefined;
  readonly weight?: number | undefined;
  readonly num?:
    | {
        readonly font?: readonly string[] | undefined;
        readonly weight?: number | undefined;
        readonly space?: number | undefined;
        readonly scale?: number | undefined;
      }
    | undefined;
}
export interface MovingLook {
  readonly body?: Paint | null | undefined;
  readonly rim?: Paint | null | undefined;
  readonly shadow?: readonly DropShadow[] | null | undefined;
}
export interface PressLook {
  readonly tile?: number | undefined;
  readonly content?: number | undefined;
  readonly seconds?: number | undefined;
  readonly shadow?: readonly DropShadow[] | null | undefined;
}
export interface ControlLook {
  readonly tint?: Paint | null | undefined;
  readonly plate?: Paint | null | undefined;
  readonly track?:
    | {
        readonly fill?: Paint | undefined;
        readonly height?: number | undefined;
        readonly r?: number | null | undefined;
        readonly rangeHeight?: number | null | undefined;
      }
    | undefined;
  readonly thumb?:
    | {
        readonly fill?: Paint | null | undefined;
        readonly w?: number | undefined;
        readonly h?: number | undefined;
        readonly r?: number | undefined;
        readonly x?: number | undefined;
        readonly y?: number | undefined;
        readonly shadow?: readonly BoxShadow[] | undefined;
      }
    | undefined;
  readonly check?:
    | {
        readonly shown?: boolean | undefined;
        readonly fill?: Paint | undefined;
        readonly on?: Paint | undefined;
        readonly r?: number | Percent | undefined;
        readonly line?: number | undefined;
        readonly shadow?: readonly BoxShadow[] | undefined;
      }
    | undefined;
  readonly field?:
    | {
        readonly fill?: Paint | null | undefined;
        readonly ink?: Color | null | undefined;
        readonly shadow?: readonly BoxShadow[] | null | undefined;
      }
    | undefined;
  readonly button?:
    | {
        readonly r?: number | null | undefined;
        readonly onInk?: Color | null | undefined;
        readonly onHot?: Color | null | undefined;
      }
    | undefined;
  readonly bar?:
    | {
        readonly fill?: Paint | undefined;
        readonly hot?: Paint | null | undefined;
        readonly r?: number | undefined;
        readonly shadow?: readonly BoxShadow[] | undefined;
      }
    | undefined;
  readonly wave?: { readonly r?: number | undefined } | undefined;
}
export type StatusKind = 'done' | 'warning' | 'error';
export interface StatusLook {
  readonly done?: Color | undefined;
  readonly onDone?: Color | undefined;
  readonly warning?: Color | undefined;
  readonly onWarning?: Color | undefined;
  readonly error?: Color | undefined;
  readonly onError?: Color | undefined;
}
export type CssVars = Readonly<Record<`--tk-${string}`, string>>;
export interface Look {
  readonly body?: Paint | undefined;
  readonly bodyAlt?: Paint | null | undefined;
  readonly rim?: Paint | undefined;
  readonly shadow?: readonly DropShadow[] | undefined;
  readonly moving?: MovingLook | undefined;
  readonly ink?: Color | undefined;
  readonly muted?: Color | null | undefined;
  readonly onInk?: Color | null | undefined;
  readonly hot?: Color | undefined;
  readonly onHot?: Color | undefined;
  readonly numInk?: Color | undefined;
  readonly status?: StatusLook | undefined;
  readonly pad?: number | undefined;
  readonly press?: PressLook | undefined;
  readonly controls?: ControlLook | undefined;
  readonly light?: boolean | undefined;
  readonly vars?: CssVars | undefined;
}
export type Tones = { readonly [T in Tone]?: Look | undefined };
export interface ThemeLayer {
  readonly wall?: WallLook | undefined;
  readonly page?: PageLook | undefined;
  readonly type?: TypeLook | undefined;
  readonly common?: Look | undefined;
  readonly tile?: Look | undefined;
  readonly tones?: Tones | undefined;
  readonly guest?: Look | undefined;
  readonly guestTones?: Tones | undefined;
}
export interface ThemeDefinition extends ThemeLayer {
  readonly name: string;
  readonly label?: string | undefined;
  readonly page: PageLook & { readonly ground: Color; readonly ink: Color; readonly pick: Color };
  readonly common: Look & { readonly hot: Color; readonly onHot: Color };
  readonly dark?: ThemeLayer | undefined;
}
export interface ThemeOverrides extends ThemeLayer {
  readonly name: string;
  readonly label?: string | undefined;
  readonly dark?: ThemeLayer | undefined;
}

export type ThemePlace =
  | { readonly kind: 'root' | 'tile' | 'guest'; readonly mode: Mode }
  | { readonly kind: 'tones' | 'guestTones'; readonly mode: Mode; readonly tone: Tone };
export type FieldKind =
  | 'px'
  | 'number'
  | 'em'
  | 'seconds'
  | 'word'
  | 'joint'
  | 'length'
  | 'shown'
  | 'flag'
  | 'fonts'
  | 'color'
  | 'paint'
  | 'drops'
  | 'boxes';
export interface ThemeField {
  readonly token: `--tk-${string}`;
  readonly path: string;
  readonly kind: FieldKind;
  readonly words?: readonly string[];
  readonly moving?: `--tk-${string}`;
}
