import type { ResolvedColor, ResolvedNum, ResolvedPoint } from './types';

export interface Inputs {
  mx: number;
  my: number;
  hue: number;
  px?: number;
  py?: number;
}

export function evalNum(n: ResolvedPoint, inputs: Inputs, size = 0): number {
  if (typeof n === 'number') return n;
  if ('pointer' in n) {
    const at = n.pointer === 'x' ? inputs.px : inputs.py;
    return at ?? evalNum(n.rest, inputs, size);
  }
  return (
    n.base + ((n.pct ?? 0) * size) / 100 + (n.mx ?? 0) * inputs.mx + (n.my ?? 0) * inputs.my + (n.hue ?? 0) * inputs.hue
  );
}

export type Rgba = [r: number, g: number, b: number, a: number];

export function evalColor(color: ResolvedColor, inputs: Inputs, ink: Rgba = [0, 0, 0, 1]): Rgba {
  if (typeof color === 'string') {
    const at = (i: number) => Number.parseInt(color.slice(i, i + 2), 16) / 255;
    return [at(1), at(3), at(5), color.length > 7 ? at(7) : 1];
  }
  if ('ink' in color) return [ink[0], ink[1], ink[2], ink[3] * color.ink];
  const [L, C, H] = color.oklch.slice(0, 3).map((n) => evalNum(n as ResolvedNum, inputs)) as [number, number, number];
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const gamma = (v: number) => Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  return [
    gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    gamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    color.oklch[3],
  ];
}
