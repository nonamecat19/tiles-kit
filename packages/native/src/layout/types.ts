import type { LayoutName } from '../settings';

export type Corner = 'tl' | 'tr' | 'br' | 'bl';

export interface Size {
  readonly w: number;
  readonly h: number;
}

export type Sizes = Readonly<Record<string, Size>>;

export interface TileSize extends Size {
  readonly upTo?: Readonly<Record<number, Size>> | undefined;
}

export type Cuts = { readonly [C in Corner]?: Size | undefined };
export type AreaGrid = readonly (readonly (string | null)[])[];
export type Areas = Readonly<Record<number, AreaGrid>>;

export interface Shape {
  w: number;
  h: number;
  cut?: Cuts | undefined;
}

export interface Item {
  id: string;
  w: number;
  h: number;
  cut?: Cuts | undefined;
  slot?: string | undefined;
  area?: string | undefined;
}

export interface Placed {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cut: Cuts;
  host?: string;
}

export interface PackOptions {
  layout?: LayoutName | undefined;
  fill?: boolean | undefined;
  rows?: number | undefined;
  areas?: Areas | undefined;
}

export interface Board {
  cols: number;
  rows: number;
  items: Placed[];
  missing: string[];
  at(x: number, y: number): string | undefined;
}

export const CORNERS: readonly Corner[] = ['tl', 'tr', 'br', 'bl'];
