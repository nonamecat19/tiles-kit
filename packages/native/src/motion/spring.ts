export const STEP = 1 / 240;

export interface Spring {
  x: number;
  v: number;
  to: number;
  k: number;
}

export function spring(x: number): Spring {
  return { x, v: 0, to: x, k: 1 };
}

export function isAwake(s: Spring): boolean {
  return s.x !== s.to || s.v !== 0;
}

export function sendTo(s: Spring, to: number, jump: boolean): void {
  s.to = to;
  if (jump) {
    s.x = to;
    s.v = 0;
  }
}

export function carryTo(s: Spring, to: number): void {
  if (isAwake(s)) {
    s.x += to - s.to;
    s.to = to;
  } else sendTo(s, to, true);
}

export function advance(s: Spring, dt: number, stiff: number, damp: number): boolean {
  const k = stiff * s.k;
  const c = 2 * damp * Math.sqrt(k);
  for (let left = dt; left > 0; left -= STEP) {
    const h = Math.min(left, STEP);
    s.v += (k * (s.to - s.x) - c * s.v) * h;
    s.x += s.v * h;
  }
  if (Math.abs(s.to - s.x) < 0.08 && Math.abs(s.v) < 2) {
    s.x = s.to;
    s.v = 0;
    return false;
  }
  return true;
}

export function lead(a: Spring, b: Spring, stretch: number): void {
  const da = a.to - a.x;
  const db = b.to - b.x;
  a.k = b.k = 1;
  if (!stretch || da * db <= 0 || Math.min(Math.abs(da), Math.abs(db)) <= 2) return;
  const front = 1 + stretch * 1.3;
  const back = 1 - stretch * 0.5;
  a.k = da > 0 ? back : front;
  b.k = da > 0 ? front : back;
}
