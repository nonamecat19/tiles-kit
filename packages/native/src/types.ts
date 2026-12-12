export type Corner = 'tl' | 'tr' | 'br' | 'bl';
export type CornerStyle = 'round' | 'squircle' | 'bevel';
export type LayoutName = 'dense' | 'flow' | 'columns' | 'rows' | 'areas' | 'rail';
export type Joint = 'equal' | 'gap' | number;
export type Seat = 'concentric' | 'round';
export type Size = readonly [w: number, h: number];
export type Cuts = Partial<Record<Corner, Size>>;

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
  layout?: LayoutName;
  fill?: boolean;
  rows?: number;
  areas?: Readonly<Record<number, readonly string[]>>;
}

export interface Board {
  cols: number;
  rows: number;
  items: Placed[];
  missing: string[];
  at(x: number, y: number): string | undefined;
}

export const CORNERS: readonly Corner[] = ['tl', 'tr', 'br', 'bl'];
