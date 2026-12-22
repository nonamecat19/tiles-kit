export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

const FORM = /^(\d{4})-(\d{2})-(\d{2})$/;
const CYCLE = 146097;
const EPOCH = 719468;
export const FIRST_YEAR = 1;
export const LAST_YEAR = 9999;

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

export const daysInMonth = (year: number, month: number): number =>
  month === 2 ? (isLeap(year) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;

export function readDate(value: string | null | undefined): DateParts | null {
  const found = FORM.exec(value ?? '');
  if (!found) return null;
  const [year, month, day] = found.slice(1).map(Number) as [number, number, number];
  if (year < FIRST_YEAR || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export const writeDate = ({ year, month, day }: DateParts): string =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

export function dayNumber({ year, month, day }: DateParts): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const inEra = y - era * 400;
  const inYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * CYCLE + inEra * 365 + Math.floor(inEra / 4) - Math.floor(inEra / 100) + inYear - EPOCH;
}

export function dateOfNumber(count: number): DateParts {
  const shifted = count + EPOCH;
  const era = Math.floor(shifted / CYCLE);
  const inEra = shifted - era * CYCLE;
  const years = Math.floor(
    (inEra - Math.floor(inEra / 1460) + Math.floor(inEra / 36524) - Math.floor(inEra / 146096)) / 365,
  );
  const inYear = inEra - (365 * years + Math.floor(years / 4) - Math.floor(years / 100));
  const shiftedMonth = Math.floor((5 * inYear + 2) / 153);
  const month = shiftedMonth + (shiftedMonth < 10 ? 3 : -9);
  return {
    year: years + era * 400 + (month <= 2 ? 1 : 0),
    month,
    day: inYear - Math.floor((153 * shiftedMonth + 2) / 5) + 1,
  };
}

const FIRST = dayNumber({ year: FIRST_YEAR, month: 1, day: 1 });
const LAST = dayNumber({ year: LAST_YEAR, month: 12, day: 31 });

export const weekdayOf = (date: DateParts): Weekday => ((((dayNumber(date) + 4) % 7) + 7) % 7) as Weekday;

export const addDays = (date: DateParts, days: number): DateParts =>
  dateOfNumber(Math.min(LAST, Math.max(FIRST, dayNumber(date) + days)));

export function addMonths({ year, month, day }: DateParts, months: number): DateParts {
  const index = Math.min(LAST_YEAR * 12 + 11, Math.max(FIRST_YEAR * 12, year * 12 + month - 1 + months));
  const [nextYear, nextMonth] = [Math.floor(index / 12), (index % 12) + 1];
  return { year: nextYear, month: nextMonth, day: Math.min(day, daysInMonth(nextYear, nextMonth)) };
}

export const weekBegin = (date: DateParts, first: Weekday): DateParts =>
  addDays(date, -((weekdayOf(date) - first + 7) % 7));

export const weekEnd = (date: DateParts, first: Weekday): DateParts =>
  addDays(date, 6 - ((weekdayOf(date) - first + 7) % 7));

export function monthWeeks(year: number, month: number, first: Weekday): (DateParts | null)[][] {
  const skip = (weekdayOf({ year, month, day: 1 }) - first + 7) % 7;
  const count = daysInMonth(year, month);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - skip + 1;
      return day < 1 || day > count ? null : { year, month, day };
    }),
  );
}

export const inside = (value: string, min?: string, max?: string): boolean =>
  !(readDate(min) && value < min!) && !(readDate(max) && value > max!);

export function clampDate(value: string, min?: string, max?: string): string {
  if (readDate(min) && value < min!) return min!;
  if (readDate(max) && value > max!) return max!;
  return value;
}

export const todayOf = (now: Date = new Date()): string =>
  writeDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
