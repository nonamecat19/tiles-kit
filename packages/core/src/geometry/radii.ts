import type { CornerStyle, Joint, Seat } from '../settings';

export const BEVEL = 2 - Math.SQRT2;

export const offset = (r: number, gap: number, corner: CornerStyle = 'round'): number =>
  r + (corner === 'bevel' ? gap * BEVEL : gap);

export function jointRadius(R: number, gap: number, joint: Joint): number {
  if (joint === 'gap') return Math.min(R, gap);
  return typeof joint === 'number' ? Math.min(R, joint) : R;
}

export const seatRadius = (R: number, inset: number, seat: Seat, W: number, H: number): number =>
  seat === 'round' ? Math.min(W, H) / 2 : Math.max(R - inset, Math.min(R, 6));
