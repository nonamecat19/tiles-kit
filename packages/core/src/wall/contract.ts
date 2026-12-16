import type { Saved, SavedInput } from '../arrangement/saved';
import type { Areas } from '../layout/types';
import type { TileOptions } from '../plan/types';
import type { Breaks, SettingsPart } from '../settings';
import type { Labels } from './editing/labels';

export type Material = 'glass' | 'frost' | 'smoke' | 'line' | 'window';
export type Tiles<Id extends string = string> = { readonly [K in Id]?: TileOptions | undefined };

export interface WallOptions<Id extends string = string> extends SettingsPart {
  cols?: number | undefined;
  breaks?: Breaks | undefined;
  areas?: Areas | undefined;
  tiles?: Tiles<Id> | undefined;
  labels?: Partial<Labels> | undefined;
}

const OPTIONS: Readonly<Record<keyof WallOptions, true>> = {
  gap: true,
  r: true,
  corner: true,
  joint: true,
  nest: true,
  inset: true,
  seat: true,
  layout: true,
  fill: true,
  aspect: true,
  cell: true,
  rows: true,
  stiff: true,
  damp: true,
  stretch: true,
  stagger: true,
  travel: true,
  quant: true,
  tilt: true,
  ring: true,
  cols: true,
  breaks: true,
  areas: true,
  tiles: true,
  labels: true,
};

export const WALL_OPTIONS = Object.keys(OPTIONS) as readonly (keyof WallOptions)[];

export interface WallItem<Id extends string = string> {
  x: number;
  y: number;
  w: number;
  h: number;
  host: Id | null;
}

export interface WallInfo<Id extends string = string> {
  cols: number;
  rows: number;
  cell: number;
  cellHeight: number;
  gap: number;
  r: number;
  joint: number;
  concave: number;
  width: number;
  height: number;
  order: Id[];
  missing: Id[];
  items: Record<string, WallItem<Id>>;
}

export type WallErrorCode = 'duplicate-id' | 'unknown-tile' | 'invalid-value' | 'areas';

export class WallError extends Error {
  override readonly name = 'WallError';
  readonly code: WallErrorCode;
  readonly tiles: readonly string[];

  constructor(code: WallErrorCode, message: string, tiles: readonly string[] = []) {
    super(message);
    this.code = code;
    this.tiles = tiles;
  }
}

export interface WallEvents {
  'tk-layout': CustomEvent<WallInfo>;
  'tk-break': CustomEvent<{ from: number; to: number }>;
  'tk-open': CustomEvent<{ id: string | null }>;
  'tk-order': CustomEvent<{ order: string[] }>;
  'tk-save': CustomEvent<Saved>;
  'tk-rest': CustomEvent<null>;
  'tk-error': CustomEvent<{ error: WallError }>;
}

declare global {
  interface HTMLElementEventMap extends WallEvents {}
}

export interface Wall<Id extends string = string> {
  readonly element: HTMLElement;
  readonly editing: boolean;
  readonly opened: Id | null;
  set(options: WallOptions<Id>): this;
  edit(on?: boolean): this;
  open(id: Id | null): this;
  save(): Saved<Id>;
  load(saved: SavedInput<Id> | null | undefined): this;
  info(): WallInfo<Id> | null;
  settled(): Promise<void>;
  refresh(): this;
  batch(run: () => void): this;
  destroy(): void;
}
