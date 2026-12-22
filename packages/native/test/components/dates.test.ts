import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  addDays,
  addMonths,
  clampDate,
  dateOfNumber,
  dayNumber,
  daysInMonth,
  inside,
  monthWeeks,
  readDate,
  todayOf,
  weekBegin,
  weekEnd,
  weekdayOf,
  writeDate,
} from '../../src/components/pickers/dates';
import type { DateParts } from '../../src/components/pickers/dates';
import {
  clockOf,
  dateText,
  fullDate,
  halfName,
  monthTitle,
  timeText,
  weekStartFrom,
  weekStartOf,
  weekdayName,
} from '../../src/components/pickers/locale';
import {
  isHourOpen,
  insideTimes,
  minuteList,
  nearestTime,
  readTime,
  writeTime,
} from '../../src/components/pickers/times';

const of = (value: string) => readDate(value)!;
const move = (value: string, by: (date: DateParts) => DateParts) => writeDate(by(of(value)));
const ZONES = [
  'UTC',
  'Europe/Kyiv',
  'America/Los_Angeles',
  'Pacific/Kiritimati',
  'Pacific/Pago_Pago',
  'Asia/Kathmandu',
];

afterEach(() => vi.unstubAllEnvs());

describe.each(ZONES)('in %s', (zone) => {
  const enter = () => vi.stubEnv('TZ', zone);

  test('days run on through every change of the clock', () => {
    enter();
    for (const start of ['2026-03-01', '2026-10-20', '2026-12-25', '2028-02-20']) {
      let date = of(start);
      for (let i = 0; i < 40; i++) {
        const next = addDays(date, 1);
        expect(dayNumber(next) - dayNumber(date)).toBe(1);
        expect(weekdayOf(next)).toBe((weekdayOf(date) + 1) % 7);
        expect(new Date(next.year, next.month - 1, next.day, 12).getDay()).toBe(weekdayOf(next));
        date = next;
      }
    }
  });

  test('the names belong to the same day', () => {
    enter();
    expect(fullDate(of('2026-03-29'), 'en-GB')).toMatch(/^Sunday,? 29 March 2026$/);
    expect(dateText(of('2026-01-01'), 'en-US')).toBe('Jan 1, 2026');
    expect(monthTitle(2026, 12, 'uk')).toMatch(/^Грудень 2026/);
    expect(timeText({ hours: 2, minutes: 30 }, 'en-GB', 24)).toBe('02:30');
    expect(timeText({ hours: 0, minutes: 5 }, 'en-US', 12)).toMatch(/^12:05\sAM$/);
  });

  test('today is the day on the wall', () => {
    enter();
    expect(todayOf(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(todayOf(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
  });
});

test('the zones are really different', () => {
  const days = ZONES.map((zone) => {
    vi.stubEnv('TZ', zone);
    return todayOf(new Date(Date.UTC(2026, 11, 31, 11)));
  });
  expect(new Set(days).size).toBeGreaterThan(1);
});

test('only real dates are read', () => {
  for (const good of ['2028-02-29', '2000-02-29', '0001-01-01', '9999-12-31', '2026-02-28'])
    expect(writeDate(of(good))).toBe(good);
  const bad = ['', '2026-02-29', '1900-02-29', '2026-2-1', '2026-13-01', '2026-00-10', '2026-04-31', '0000-01-01', 'x'];
  for (const value of bad) expect(readDate(value), value).toBeNull();
});

test('counting days agrees with the platform over eight centuries', () => {
  for (let count = -200000; count < 100000; count += 17) {
    const date = new Date(count * 86400000);
    const parts = { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
    expect(dateOfNumber(count)).toEqual(parts);
    expect(dayNumber(parts)).toBe(count);
    expect(weekdayOf(parts)).toBe(date.getUTCDay());
  }
});

test('months keep the day or take the last one', () => {
  expect(move('2026-01-31', (d) => addMonths(d, 1))).toBe('2026-02-28');
  expect(move('2028-01-31', (d) => addMonths(d, 1))).toBe('2028-02-29');
  expect(move('2028-02-29', (d) => addMonths(d, 12))).toBe('2029-02-28');
  expect(move('2026-01-15', (d) => addMonths(d, -1))).toBe('2025-12-15');
  expect(move('2026-12-31', (d) => addDays(d, 1))).toBe('2027-01-01');
  expect(move('9999-12-31', (d) => addDays(d, 1))).toBe('9999-12-31');
  expect(move('0001-01-31', (d) => addMonths(d, -1))).toBe('0001-01-31');
  expect(daysInMonth(2100, 2)).toBe(28);
});

test('weeks begin where asked', () => {
  expect(move('2026-12-10', (d) => weekBegin(d, 1))).toBe('2026-12-07');
  expect(move('2026-12-10', (d) => weekEnd(d, 1))).toBe('2026-12-13');
  expect(move('2026-12-10', (d) => weekBegin(d, 0))).toBe('2026-12-06');
  expect(move('2026-12-10', (d) => weekBegin(d, 6))).toBe('2026-12-05');
  const march = monthWeeks(2026, 3, 1);
  expect(march).toHaveLength(6);
  expect(march[0]!.map((date) => date?.day ?? 0)).toEqual([0, 0, 0, 0, 0, 0, 1]);
  expect(march.flat().filter(Boolean)).toHaveLength(31);
});

test('limits are inclusive and wrong ones are ignored', () => {
  expect(inside('2026-02-01', '2026-02-01', '2026-02-01')).toBe(true);
  expect(inside('2026-01-31', '2026-02-01')).toBe(false);
  expect(inside('2026-01-31', 'soon', '')).toBe(true);
  expect(clampDate('2026-05-01', undefined, '2026-04-30')).toBe('2026-04-30');
});

test('the week starts by the locale, also where Intl does not know', () => {
  expect(['uk', 'en-GB', 'de', 'en-US', 'pt-BR', 'ar-EG'].map((tag) => weekStartOf(tag))).toEqual([1, 1, 1, 0, 0, 6]);
  const tags = ['uk', 'uk-UA', 'en-GB', 'de', 'fr-CA', 'en', 'en-US', 'ja', 'he', 'fa', 'ar-AE', 'zh-Hant-TW', 'xx'];
  expect(tags.map(weekStartFrom)).toEqual([1, 1, 1, 1, 0, 0, 0, 0, 0, 6, 6, 0, 1]);
  const { Locale } = Intl;
  try {
    Object.assign(Intl, { Locale: undefined });
    expect(weekStartOf('en-US')).toBe(0);
    expect(weekStartOf('uk')).toBe(1);
  } finally {
    Object.assign(Intl, { Locale });
  }
});

test('names and the clock follow the locale', () => {
  expect(weekdayName(1, 'uk', 'long')).toBe('Понеділок');
  expect(weekdayName(0, 'en', 'short')).toBe('Sun');
  expect(fullDate(of('2026-12-07'), 'th-TH')).toContain('2026');
  expect(['uk', 'en-GB', 'de', 'en-US', 'ar-EG', 'hi'].map((tag) => clockOf(tag))).toEqual([24, 24, 24, 12, 12, 12]);
  expect([halfName('am', 'en-US'), halfName('pm', 'en-US'), halfName('pm', 'ja')]).toEqual(['AM', 'PM', '午後']);
});

test('times are read, limited and stepped', () => {
  expect(readTime('23:59')).toEqual({ hours: 23, minutes: 59 });
  for (const bad of ['24:00', '9:30', '09:60', '', '09:30:00']) expect(readTime(bad)).toBeNull();
  expect(writeTime({ hours: 7, minutes: 5 })).toBe('07:05');
  expect(minuteList(15)).toEqual([0, 15, 30, 45]);
  expect(minuteList(15, 7)).toEqual([0, 7, 15, 30, 45]);
  expect([minuteList(0).length, minuteList(NaN).length, minuteList(90)]).toEqual([60, 12, [0]]);
  expect([insideTimes('09:00', '09:00', '17:00'), insideTimes('17:01', '09:00', '17:00')]).toEqual([true, false]);
  expect([insideTimes('23:00', '22:00', '06:00'), insideTimes('12:00', '22:00', '06:00')]).toEqual([true, false]);
  expect(isHourOpen(17, minuteList(15), { max: '17:00' })).toBe(true);
  expect(isHourOpen(18, minuteList(15), { max: '17:00' })).toBe(false);
  expect(nearestTime({ hours: 17, minutes: 45 }, minuteList(15), { max: '17:20' })).toEqual({ hours: 17, minutes: 15 });
});
