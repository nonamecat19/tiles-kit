import type { Inputs, ResolvedDrop } from '@tiles-kit/themes';
import { dropShadow, toRgba, toText } from '../theme/color';

export interface ShadowRing {
  dx: number;
  dy: number;
  width: number;
  color: string;
  opacity: number;
}

const REACH = 2;
const UNDER = -0.3;
const TEXT = /^(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (.+)$/;

const tail = (at: number) => 1 / (1 + Math.exp(1.7 * at));

function ringsOf(text: string, strength: number): ShadowRing[] {
  const [, dx, dy, blur, , color] = TEXT.exec(text)!;
  const [r, g, b, a] = toRgba(color!);
  const place = { dx: Number(dx), dy: Number(dy), color: toText([r, g, b, 1]) };
  const alpha = a * strength;
  const sigma = Number(blur) / 2;
  if (!sigma) return [{ ...place, width: 0, opacity: alpha }];
  const count = Math.min(6, Math.max(2, Math.round(sigma)));
  let covered = 0;
  return Array.from({ length: count + 1 }, (_, i) => {
    const edge = REACH * (1 - i / count);
    const wanted = alpha * tail(i === count ? UNDER : edge - REACH / count / 2);
    const opacity = 1 - (1 - wanted) / (1 - covered);
    covered = wanted;
    return { ...place, width: 2 * edge * sigma, opacity };
  });
}

export const shadowRings = (
  drops: readonly ResolvedDrop[],
  inputs: Inputs,
  ink: string,
  strength: number,
): ShadowRing[] =>
  strength < 0.05
    ? []
    : dropShadow(drops, inputs, ink)
        .reverse()
        .flatMap((text) => ringsOf(text, strength));

export const bleedOf = (rings: readonly ShadowRing[]): number =>
  rings.reduce((most, { dx, dy, width }) => Math.max(most, Math.abs(dx) + width / 2, Math.abs(dy) + width / 2), 0);
