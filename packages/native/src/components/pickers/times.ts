export interface TimeParts {
  hours: number;
  minutes: number;
}

const FORM = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function readTime(value: string | null | undefined): TimeParts | null {
  const found = FORM.exec(value ?? '');
  return found ? { hours: Number(found[1]), minutes: Number(found[2]) } : null;
}

export const writeTime = ({ hours, minutes }: TimeParts): string =>
  `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

export function insideTimes(value: string, min?: string, max?: string): boolean {
  const [low, high] = [readTime(min) ? min! : '00:00', readTime(max) ? max! : '23:59'];
  return low <= high ? value >= low && value <= high : value >= low || value <= high;
}

export function minuteList(step = 5, extra?: number): number[] {
  const by = Number.isFinite(step) ? Math.min(60, Math.max(1, Math.floor(step))) : 5;
  const list = Array.from({ length: Math.ceil(60 / by) }, (_, i) => i * by);
  return extra === undefined || list.includes(extra) ? list : [...list, extra].sort((a, b) => a - b);
}

export interface TimeLimits {
  min?: string | undefined;
  max?: string | undefined;
}

export const isHourOpen = (hours: number, list: readonly number[], { min, max }: TimeLimits): boolean =>
  list.some((minutes) => insideTimes(writeTime({ hours, minutes }), min, max));

export function nearestTime(time: TimeParts, list: readonly number[], { min, max }: TimeLimits): TimeParts | null {
  const aim = time.hours * 60 + time.minutes;
  let best: TimeParts | null = null;
  let distance = Infinity;
  for (let turn = 0; turn < 24; turn++) {
    const hours = (time.hours + turn) % 24;
    for (const minutes of list) {
      const away = Math.abs(hours * 60 + minutes - aim) + (hours === time.hours ? 0 : 1440);
      if (away >= distance || !insideTimes(writeTime({ hours, minutes }), min, max)) continue;
      best = { hours, minutes };
      distance = away;
    }
  }
  return best;
}
