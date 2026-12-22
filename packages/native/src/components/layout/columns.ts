export interface ColumnsInput {
  columns?: number | undefined;
  min?: number | undefined;
  gap: number;
  width: number | null;
}

export function columnsOf({ columns, min, gap, width }: ColumnsInput): number {
  const most = columns === undefined ? Infinity : Math.max(1, Math.floor(columns));
  if (min === undefined) return most === Infinity ? 1 : most;
  if (width === null) return 1;
  const fit = Math.floor((width + gap + 0.01) / Math.max(1, min + gap));
  return Math.max(1, Math.min(most, fit));
}

export const shareOf = (columns: number): `${number}%` => `${Math.floor(1e5 / columns) / 1e3}%`;
