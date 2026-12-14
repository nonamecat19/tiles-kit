export type Rgba = readonly [r: number, g: number, b: number, a: number];

export const AA = 4.5;

let pen: CanvasRenderingContext2D | null = null;

export function toRgba(css: string): Rgba {
  pen ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', {
    willReadFrequently: true,
  })!;
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = '#000';
  pen.fillStyle = css;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data as unknown as [number, number, number, number];
  return [r, g, b, a / 255];
}

export const toHex = (c: Rgba): string =>
  `#${c
    .slice(0, 3)
    .map((v) => Math.round(v).toString(16).padStart(2, '0'))
    .join('')}`;

const over = (top: Rgba, under: Rgba): Rgba => {
  const mix = (i: 0 | 1 | 2) => top[i] * top[3] + under[i] * (1 - top[3]);
  return [mix(0), mix(1), mix(2), 1];
};

const luminance = (c: Rgba): number => {
  const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);
};

export function ratio(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const COLOR =
  /(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab|color|color-mix)\((?:[^()]|\([^()]*\))*\)|#[0-9a-f]{3,8}\b|\btransparent\b/gi;

function layers(image: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  [...image].forEach((ch, i) => {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(image.slice(from, i));
      from = i + 1;
    }
  });
  out.push(image.slice(from));
  return out.map((s) => s.trim()).filter((s) => s && s !== 'none');
}

export function groundColors(style: CSSStyleDeclaration, page: Rgba): Rgba[] {
  const color = toRgba(style.backgroundColor);
  const base = over(color, page);
  const image = color[3] === 1 ? undefined : layers(style.backgroundImage).at(-1);
  const stops = (image?.match(COLOR) ?? []).map((c) => over(toRgba(c), page));
  if (!stops.length) return [base];
  const out: Rgba[] = [stops[0]!];
  stops.slice(1).forEach((to, i) => {
    const from = stops[i]!;
    for (let k = 1; k <= 8; k++) {
      const at = (n: 0 | 1 | 2) => from[n] + ((to[n] - from[n]) * k) / 8;
      out.push([at(0), at(1), at(2), 1]);
    }
  });
  return out;
}

export interface Range {
  min: number;
  max: number;
}

export function contrast(text: string, grounds: readonly Rgba[]): Range {
  const ink = toRgba(text);
  const all = grounds.map((g) => ratio(over(ink, g), g));
  return { min: Math.min(...all), max: Math.max(...all) };
}

export const show = (n: number): string => (Math.floor(n * 100) / 100).toFixed(2);
