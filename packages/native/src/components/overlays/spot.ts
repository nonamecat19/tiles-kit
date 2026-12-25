export type FloatSide = 'top' | 'bottom' | 'start' | 'end';
export type FloatAlign = 'start' | 'center' | 'end';
type Side = 'top' | 'bottom' | 'left' | 'right';

export interface Anchor {
  x: number;
  y: number;
  w: number;
  h: number;
  rtl: boolean;
}

export interface Frame {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Wish {
  side: FloatSide;
  align: FloatAlign;
  gap: number;
}

export interface Spot {
  side: Side;
  left: number;
  top: number;
  room: number;
}

export const EDGE = 8;
const OPPOSITE: Readonly<Record<Side, Side>> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

const sideOf = (side: FloatSide, rtl: boolean): Side =>
  side === 'top' || side === 'bottom' ? side : (side === 'start') === rtl ? 'right' : 'left';

export function spotOf(at: Anchor, size: { w: number; h: number } | null, wish: Wish, frame: Frame): Spot {
  const { gap, align } = wish;
  const [w, h] = [size?.w ?? 0, size?.h ?? 0];
  const space: Record<Side, number> = {
    top: at.y - gap - frame.top,
    bottom: frame.bottom - at.y - at.h - gap,
    left: at.x - gap - frame.left,
    right: frame.right - at.x - at.w - gap,
  };
  const free = (side: Side) => space[side] - (side === 'top' || side === 'bottom' ? h : w);
  const wanted = sideOf(wish.side, at.rtl);
  const order: Side[] = [wanted, OPPOSITE[wanted], 'top', 'bottom'];
  const side =
    order.find((one) => free(one) >= -0.5) ?? order.reduce((best, one) => (free(one) > free(best) ? one : best));
  const across = side === 'top' || side === 'bottom';
  const clamp = (value: number, length: number, from: number, to: number) =>
    Math.max(from, Math.min(value, to - length));
  const along = (from: number, length: number, own: number, flip: boolean) =>
    align === 'center' ? from + (length - own) / 2 : (align === 'start') !== flip ? from : from + length - own;
  const most = Math.max(0, space.top, space.bottom);
  const room = across ? Math.max(0, size ? space[side] : most) : frame.bottom - frame.top;
  return {
    side,
    left: across
      ? clamp(along(at.x, at.w, w, at.rtl), w, frame.left, frame.right)
      : side === 'left'
        ? at.x - gap - w
        : at.x + at.w + gap,
    top: across
      ? side === 'top'
        ? at.y - gap - Math.min(h, room)
        : at.y + at.h + gap
      : clamp(along(at.y, at.h, h, false), h, frame.top, frame.bottom),
    room,
  };
}
