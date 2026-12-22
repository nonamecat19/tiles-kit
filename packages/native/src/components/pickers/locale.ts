import type { DateParts, Weekday } from './dates';
import type { TimeParts } from './times';

const SUNDAY =
  'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW';
const SATURDAY = 'AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY';
const HOMES: Readonly<Record<string, string>> = {
  am: 'ET',
  ar: 'EG',
  bn: 'BD',
  en: 'US',
  fa: 'IR',
  he: 'IL',
  hi: 'IN',
  id: 'ID',
  ja: 'JP',
  km: 'KH',
  ko: 'KR',
  my: 'MM',
  ne: 'NP',
  pt: 'BR',
  th: 'TH',
  ur: 'PK',
};

type WeekLocale = Intl.Locale & {
  getWeekInfo?: () => { firstDay?: number };
  weekInfo?: { firstDay?: number };
};

const known = new Map<string, Intl.DateTimeFormat>();

function writer(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale ?? ''}|${JSON.stringify(options)}`;
  let found = known.get(key);
  if (!found) {
    found = new Intl.DateTimeFormat(locale, { calendar: 'gregory', ...options, timeZone: 'UTC' });
    known.set(key, found);
  }
  return found;
}

function moment({ year, month, day }: DateParts, { hours, minutes }: TimeParts = { hours: 12, minutes: 0 }): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hours, minutes);
  return date;
}

const raise = (text: string, locale: string | undefined) => {
  const [first = ''] = text;
  return first.toLocaleUpperCase(locale) + text.slice(first.length);
};

const localeOf = (locale: string | undefined): string => {
  try {
    return locale ?? new Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return 'en-US';
  }
};

export function weekStartFrom(tag: string): Weekday {
  const [language = '', ...rest] = tag.split('-u-')[0]!.split(/[-_]/);
  const region = rest.find((part) => /^[a-z]{2}$/i.test(part))?.toUpperCase() ?? HOMES[language.toLowerCase()] ?? '';
  if (region && SUNDAY.split(' ').includes(region)) return 0;
  if (region && SATURDAY.split(' ').includes(region)) return 6;
  return region === 'MV' ? 5 : 1;
}

export function weekStartOf(locale?: string): Weekday {
  const tag = localeOf(locale);
  try {
    const info = new Intl.Locale(tag) as WeekLocale;
    const first = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    if (first !== undefined && first >= 1 && first <= 7) return (first % 7) as Weekday;
  } catch {
    return weekStartFrom(tag);
  }
  return weekStartFrom(tag);
}

export const dateText = (
  date: DateParts,
  locale?: string,
  format: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
): string => writer(locale, format).format(moment(date));

export const fullDate = (date: DateParts, locale?: string): string =>
  dateText(date, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const monthTitle = (year: number, month: number, locale?: string): string =>
  raise(dateText({ year, month, day: 1 }, locale, { month: 'long', year: 'numeric' }), locale);

export const monthName = (month: number, locale: string | undefined, width: 'short' | 'long'): string =>
  raise(dateText({ year: 2023, month, day: 1 }, locale, { month: width }), locale);

export const weekdayName = (weekday: Weekday, locale: string | undefined, width: 'short' | 'long'): string =>
  raise(dateText({ year: 2023, month: 1, day: 1 + weekday }, locale, { weekday: width }), locale);

export const plainNumber = (value: number, locale?: string, digits = 1): string =>
  new Intl.NumberFormat(locale, { useGrouping: false, minimumIntegerDigits: digits }).format(value);

export const timeText = (time: TimeParts, locale: string | undefined, clock: 12 | 24): string =>
  writer(
    locale,
    clock === 24
      ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
      : { hour: 'numeric', minute: '2-digit', hour12: true },
  ).format(moment({ year: 2023, month: 1, day: 1 }, time));

export const clockOf = (locale?: string): 12 | 24 =>
  writer(locale, { hour: 'numeric' })
    .format(moment({ year: 2023, month: 1, day: 1 }, { hours: 13, minutes: 0 }))
    .includes(plainNumber(13, locale))
    ? 24
    : 12;

export function halfName(half: 'am' | 'pm', locale?: string): string {
  try {
    const parts = writer(locale, { hour: 'numeric', hour12: true }).formatToParts(
      moment({ year: 2023, month: 1, day: 1 }, { hours: half === 'am' ? 9 : 15, minutes: 0 }),
    );
    return parts.find(({ type }) => type === 'dayPeriod')?.value ?? half.toUpperCase();
  } catch {
    return half.toUpperCase();
  }
}
