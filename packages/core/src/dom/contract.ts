import type { Saved } from '../engine/model';
import type { Settings } from '../engine/settings';
import type { Labels } from './labels';

export type WallOptions = { [K in keyof Settings]?: Settings[K] | undefined } & {
  cols?: number | undefined;
  breaks?: Readonly<Record<number, number>> | undefined;
  areas?: Readonly<Record<number, readonly string[]>> | undefined;
  labels?: Partial<Labels> | undefined;
};

export interface WallItem {
  x: number;
  y: number;
  w: number;
  h: number;
  host: string | null;
}

export interface WallInfo {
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
  order: string[];
  missing: string[];
  items: Record<string, WallItem>;
}

export interface WallEvents {
  'tk-layout': CustomEvent<WallInfo>;
  'tk-break': CustomEvent<{ from: number; to: number }>;
  'tk-rest': CustomEvent<null>;
  'tk-order': CustomEvent<{ order: string[] }>;
  'tk-error': CustomEvent<{ error: Error }>;
}

export interface Wall {
  readonly element: HTMLElement;
  readonly editing: boolean;
  readonly focused: string | null;
  set(options: WallOptions): Wall;
  edit(on?: boolean): Wall;
  focus(id: string | null): Wall;
  save(): Saved;
  load(saved: Partial<Saved> | null | undefined): Wall;
  info(): WallInfo | null;
  refresh(): Wall;
  destroy(): void;
}
