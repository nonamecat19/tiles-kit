import type { Corner, Cuts, Size } from './types';

export function parseSize(text: string | null | undefined, cols: number): Size {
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

export function parseCuts(text: string | null | undefined): Cuts {
  const cuts: Cuts = {};
  for (const m of (text ?? '').matchAll(/(tl|tr|br|bl):(\d+)x(\d+)/g))
    cuts[m[1] as Corner] = [Number(m[2]), Number(m[3])];
  return cuts;
}

export function parseAreas(text: string): Record<number, string[]> {
  const areas: Record<number, string[]> = {};
  for (const part of text.split(';')) {
    const m = /^\s*(\d+)\s*:\s*(.+?)\s*$/.exec(part);
    if (m) areas[Number(m[1])] = m[2]!.split('|').map((row) => row.trim());
  }
  return areas;
}

export function parseBreaks(text: string): Record<number, number> {
  const breaks: Record<number, number> = {};
  for (const m of text.matchAll(/(\d+)\s*:\s*(\d+)/g)) breaks[Number(m[1])] = Number(m[2]);
  return breaks;
}
