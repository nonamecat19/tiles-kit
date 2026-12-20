import type { Mode, StatusKind, Tone, WallLook } from '../theme/types';

export interface ResolvedLive {
  base: number;
  pct?: number;
  mx?: number;
  my?: number;
  hue?: number;
}
export type ResolvedNum = number | ResolvedLive;
export type ResolvedPoint = ResolvedNum | { pointer: 'x' | 'y'; rest: ResolvedNum };
export type ResolvedColor =
  string | { oklch: [l: ResolvedNum, c: ResolvedNum, h: ResolvedNum, alpha: number] } | { ink: number };
export interface ResolvedStop {
  color: ResolvedColor;
  at: ResolvedNum;
}
export type ResolvedFill =
  | { type: 'solid'; color: ResolvedColor }
  | { type: 'linear'; angle: ResolvedNum; stops: ResolvedStop[]; repeat: boolean }
  | {
      type: 'radial';
      shape: 'circle' | 'ellipse';
      size: [ResolvedNum, ResolvedNum] | 'farthest-corner';
      at: [ResolvedPoint, ResolvedPoint];
      stops: ResolvedStop[];
      repeat: boolean;
    }
  | { type: 'conic'; from: ResolvedNum; at: [ResolvedPoint, ResolvedPoint]; stops: ResolvedStop[]; repeat: boolean };
export interface ResolvedLayer {
  paint: ResolvedFill;
  position?: [ResolvedNum, ResolvedNum];
  size?: [ResolvedNum, ResolvedNum];
  tiled?: boolean;
}
export interface ResolvedDrop {
  dx: ResolvedNum;
  dy: ResolvedNum;
  blur: number;
  color: ResolvedColor;
}
export interface ResolvedBox extends ResolvedDrop {
  spread: number;
  inset: boolean;
}
export interface ResolvedControls {
  track: { fill: ResolvedLayer[]; height: number; r: number | null; rangeHeight: number };
  thumb: { fill: ResolvedLayer[]; w: number; h: number; r: number; x: number; y: number; shadow: ResolvedBox[] };
  check: {
    shown: boolean;
    fill: ResolvedLayer[];
    on: ResolvedLayer[];
    r: ResolvedNum;
    line: number;
    shadow: ResolvedBox[];
  };
  bar: { fill: ResolvedLayer[]; hot: ResolvedLayer[]; r: number; shadow: ResolvedBox[] };
  button: { r: number | null };
  wave: { r: number };
}
export interface ResolvedSkin {
  body: ResolvedLayer[];
  bodyAlt: ResolvedLayer[] | null;
  rim: ResolvedLayer[];
  shadow: ResolvedDrop[];
  moving: { body: ResolvedLayer[] | null; rim: ResolvedLayer[] | null; shadow: ResolvedDrop[] | null };
  ink: ResolvedColor;
  muted: ResolvedColor;
  onInk: ResolvedColor;
  hot: ResolvedColor;
  onHot: ResolvedColor;
  numInk: ResolvedColor;
  status: Record<StatusKind, { fill: ResolvedColor; on: ResolvedColor }>;
  pad: number;
  press: { tile: number; content: number; seconds: number; shadow: ResolvedDrop[] };
  controls: ResolvedControls;
}
export type ResolvedWall = { [K in keyof WallLook]-?: Exclude<WallLook[K], undefined> };
export interface ResolvedTheme {
  name: string;
  mode: Mode;
  hue: number;
  wall: ResolvedWall;
  page: {
    ground: ResolvedColor;
    ink: ResolvedColor;
    pick: ResolvedColor;
    shadow: ResolvedDrop[];
    moving: { shadow: ResolvedDrop[] | null };
  };
  type: {
    font: string[];
    size: number;
    weight: number;
    num: { font: string[]; weight: number; space: number; scale: number };
  };
  tones: Record<Tone, { tile: ResolvedSkin; guest: ResolvedSkin }>;
}
