export interface FitInput {
  full: number;
  minScale: number;
  natural: number | null;
  room: number | null;
}

const SPARE = 0.995;

export function fitOf({ full, minScale, natural, room }: FitInput): { size: number; fits: boolean } {
  if (natural === null || room === null || natural <= room + 0.01) return { size: full, fits: true };
  const least = full * Math.min(1, Math.max(0, minScale));
  const size = Math.floor(((full * room) / natural) * SPARE * 2) / 2;
  return size < least ? { size: least, fits: least * natural <= full * room } : { size, fits: true };
}
