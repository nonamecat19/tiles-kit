import type { Corner, Cuts, Size } from '../types';

export function parseSize(text: string | undefined, cols: number): Size {
  let best: Size = [1, 1];
  let limit = Infinity;
  for (const part of (text ?? '').trim().split(/\s+/)) {
    const m = /^(?:(\d+):)?(\d+)x(\d+)$/.exec(part);
    if (!m) continue;
    const at = m[1] ? Number(m[1]) : Infinity;
    if (cols <= at && at <= limit) {
      limit = at;
      best = [Number(m[2]), Number(m[3])];
    }
  }
  return best;
}

export function parseCuts(text = ''): Cuts {
  const cuts: Cuts = {};
  for (const m of text.matchAll(/(tl|tr|br|bl):(\d+)x(\d+)/g)) cuts[m[1] as Corner] = [Number(m[2]), Number(m[3])];
  return cuts;
}
