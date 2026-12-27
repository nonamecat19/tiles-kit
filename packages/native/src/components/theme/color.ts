import { evalColor, evalNum } from '@tiles-kit/themes';
import type { Inputs, ResolvedBox, ResolvedColor, ResolvedDrop, Rgba } from '@tiles-kit/themes';

const NUMBERS = /^rgba\(([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)$/;

export const toText = ([r, g, b, a]: Rgba): string =>
  `rgba(${[r, g, b].map((v) => Math.round(v * 255)).join(', ')}, ${Number(a.toFixed(3))})`;

export function toRgba(color: string): Rgba {
  const found = NUMBERS.exec(color)?.slice(1).map(Number);
  if (!found) throw new Error(`tiles-kit: "${color}" is not a color of the theme`);
  const [r, g, b, a] = found as Rgba;
  return [r / 255, g / 255, b / 255, a];
}

export const colorOf = (color: ResolvedColor, inputs: Inputs, ink?: string): string =>
  toText(evalColor(color, inputs, ink === undefined ? undefined : toRgba(ink)));

export function fade(color: string, amount: number): string {
  const [r, g, b, a] = toRgba(color);
  return toText([r, g, b, a * amount]);
}

export function mix(color: string, other: string, share: number): string {
  const rest = toRgba(other);
  return toText(toRgba(color).map((v, i) => v * share + rest[i]! * (1 - share)) as Rgba);
}

export function away(color: string): string {
  const [r, g, b] = toRgba(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5 ? 'rgba(0, 0, 0, 1)' : 'rgba(255, 255, 255, 1)';
}

const boxText = (dx: number, dy: number, blur: number, spread: number, color: string, inset = false) =>
  `${inset ? 'inset ' : ''}${[dx, dy, blur, spread].map((n) => `${Number(n.toFixed(2))}px`).join(' ')} ${color}`;

export const boxShadow = (boxes: readonly ResolvedBox[], inputs: Inputs, ink?: string): string[] =>
  boxes.map((box) =>
    boxText(
      evalNum(box.dx, inputs),
      evalNum(box.dy, inputs),
      box.blur,
      box.spread,
      colorOf(box.color, inputs, ink),
      box.inset,
    ),
  );

export function dropShadow(drops: readonly ResolvedDrop[], inputs: Inputs, ink?: string): string[] {
  const hard: [number, number][] = [];
  return drops.map((drop) => {
    const own = [evalNum(drop.dx, inputs), evalNum(drop.dy, inputs)] as const;
    let [dx, dy] = own;
    for (const [x, y] of hard) {
      if (x * own[0] + y * own[1] <= 0) continue;
      dx += x;
      dy += y;
    }
    const color = colorOf(drop.color, inputs, ink);
    if (!drop.blur && toRgba(color)[3] === 1) hard.push([...own]);
    return boxText(dx, dy, drop.blur * 2, 0, color);
  });
}
