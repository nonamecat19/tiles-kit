import type { TextStyle } from 'react-native';
import type { ThemeState } from '../theme/theme';
import { onWeb } from '../web';

export type Scale = 's' | 'm' | 'l';
export type TextAlign = 'start' | 'center' | 'end';

export const SCALES: Readonly<Record<Scale, number>> = { s: 0.88, m: 1, l: 1.12 };

const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui)$/;
const SIDES = { start: 'left', center: 'center', end: 'right' } as const;

export function faceOf({ fonts, type }: ThemeState, kind: 'text' | 'num', weight: number): TextStyle {
  const own = fonts[kind];
  if (typeof own === 'function') return { fontFamily: own(weight) };
  const known = onWeb ? weight : Math.min(900, Math.max(100, Math.round(weight / 100) * 100));
  const fontWeight = String(known) as NonNullable<TextStyle['fontWeight']>;
  if (own !== undefined) return { fontFamily: own, fontWeight };
  if (!onWeb) return { fontWeight };
  const list = kind === 'num' ? type.num.font : type.font;
  return { fontFamily: list.map((name) => (GENERIC.test(name) ? name : `"${name}"`)).join(', '), fontWeight };
}

export const alignOf = (align: TextAlign): TextStyle => ({
  textAlign: (onWeb ? align : SIDES[align]) as NonNullable<TextStyle['textAlign']>,
});
