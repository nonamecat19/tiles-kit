export interface Hsv {
  h: number;
  s: number;
  v: number;
}

export function readHex(text: string | null | undefined): string | null {
  const digits = (text ?? '').trim().replace(/^#/, '').toUpperCase();
  if (/^[0-9A-F]{3}$/.test(digits)) return `#${digits.replace(/./g, '$&$&')}`;
  return /^[0-9A-F]{6}$/.test(digits) ? `#${digits}` : null;
}

const partsOf = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
const limit = (value: number, most: number) => Math.min(most, Math.max(0, value));

export function toHsv(hex: string): Hsv {
  const [r, g, b] = partsOf(hex) as [number, number, number];
  const most = Math.max(r, g, b);
  const range = most - Math.min(r, g, b);
  const turn = range === 0 ? 0 : most === r ? (g - b) / range : most === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return { h: (turn * 60 + 360) % 360, s: most === 0 ? 0 : (range / most) * 100, v: most * 100 };
}

export function toHex({ h, s, v }: Hsv): string {
  const [share, light] = [limit(s, 100) / 100, limit(v, 100) / 100];
  const part = (from: number) => {
    const turn = (((from + h / 60) % 6) + 6) % 6;
    const value = light * (1 - share * limit(Math.min(turn, 4 - turn), 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${part(5)}${part(3)}${part(1)}`.toUpperCase();
}

export function follow(hex: string, before: Hsv): Hsv {
  if (hex === '' || toHex(before) === hex) return before;
  const { h, s, v } = toHsv(hex);
  return { h: s === 0 ? before.h : h, s: v === 0 ? before.s : s, v };
}

export function inkOn(hex: string): '#000000' | '#FFFFFF' {
  const [r, g, b] = partsOf(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return r! * 0.2126 + g! * 0.7152 + b! * 0.0722 > 0.179 ? '#000000' : '#FFFFFF';
}

export const HUES: readonly string[] = [0, 60, 120, 180, 240, 300, 360].map((h) => toHex({ h, s: 100, v: 100 }));
