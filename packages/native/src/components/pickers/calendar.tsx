import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import type { HostInstance, ViewProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Button } from '../controls/button';
import { useValue } from '../controls/value';
import { Icon } from '../text/icon';
import { Text } from '../text/text';
import { onWeb, webOnly } from '../web';
import { Cell, Gap, Grid, Line } from './cells';
import {
  addDays,
  addMonths,
  clampDate,
  daysInMonth,
  FIRST_YEAR,
  inside,
  LAST_YEAR,
  monthWeeks,
  readDate,
  todayOf,
  weekBegin,
  weekEnd,
  writeDate,
} from './dates';
import type { DateParts, Weekday } from './dates';
import { fullDate, monthName, monthTitle, plainNumber, weekdayName, weekStartOf } from './locale';
import { useBackward, useRoving } from './roving';
import type { KeyPress } from './roving';
import { wordsOf } from './words';
import type { PickerLabels } from './words';

export interface CalendarProps extends Omit<ViewProps, 'children'> {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  min?: string | undefined;
  max?: string | undefined;
  isDisabled?: ((date: string) => boolean) | undefined;
  disabled?: boolean | undefined;
  locale?: string | undefined;
  weekStart?: Weekday | undefined;
  labels?: Partial<PickerLabels> | undefined;
  autoFocus?: boolean | undefined;
}

type Page = 'days' | 'months' | 'years';

const YEARS = 12;
const WIDE = 3;
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

const Chevron = ({ back }: { back: boolean }) => (
  <Icon>
    <Svg viewBox="0 0 24 24">
      <Path d={back ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </Svg>
  </Icon>
);

const decadeOf = (year: number) => Math.floor((year - 1) / YEARS) * YEARS + 1;
const rowsOf = <T,>(list: readonly T[], width: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / width) }, (_, i) => list.slice(i * width, (i + 1) * width));
const isOpen = (from: DateParts, to: DateParts, min?: string, max?: string) =>
  !(readDate(min) && writeDate(to) < min!) && !(readDate(max) && writeDate(from) > max!);

export function Calendar(props: CalendarProps): ReactElement {
  const { value: given, defaultValue = '', onValueChange, min, max, isDisabled, disabled = false, ...others } = props;
  const { locale, weekStart, labels, autoFocus = false, style, ...rest } = others;
  const words = wordsOf(labels);
  const first = weekStart ?? weekStartOf(locale);
  const today = todayOf();
  const [value, change] = useValue(given, defaultValue, onValueChange);
  const startOf = (from: string) => clampDate(readDate(from) ? from : today, min, max);
  const [seen, setSeen] = useState(value);
  const [cursor, setCursor] = useState(() => startOf(value));
  const [page, setPage] = useState<Page>('days');
  const box = useRef<HostInstance>(null);
  const backward = useBackward(box);
  const at = readDate(cursor)!;
  const { year, month } = at;
  const id = page === 'days' ? cursor : String(page === 'months' ? month : year);
  const roving = useRoving(() => `${page}${id}`, autoFocus);
  if (seen !== value) {
    setSeen(value);
    if (readDate(value)) setCursor(startOf(value));
  }

  const isClosed = (date: string) => disabled || !inside(date, min, max) || Boolean(isDisabled?.(date));
  const isMonthOpen = (y: number, m: number) =>
    y >= FIRST_YEAR &&
    y <= LAST_YEAR &&
    isOpen({ year: y, month: m, day: 1 }, { year: y, month: m, day: daysInMonth(y, m) }, min, max);
  const areYearsOpen = (from: number, to: number) =>
    to >= FIRST_YEAR &&
    from <= LAST_YEAR &&
    isOpen(
      { year: Math.max(FIRST_YEAR, from), month: 1, day: 1 },
      { year: Math.min(LAST_YEAR, to), month: 12, day: 31 },
      min,
      max,
    );
  const go = (date: DateParts) => setCursor(clampDate(writeDate(date), min, max));
  const show = (next: Page) => {
    roving.aim();
    setPage(next);
  };
  const pick = (date: string) => {
    roving.aim();
    setCursor(date);
    change(date);
  };

  const decade = decadeOf(year);
  const years = Array.from({ length: YEARS }, (_, i) => decade + i).filter((y) => y <= LAST_YEAR);
  const span = page === 'days' ? 1 : page === 'months' ? 12 : 12 * YEARS;
  const title =
    page === 'days'
      ? monthTitle(year, month, locale)
      : page === 'months'
        ? plainNumber(year, locale)
        : `${plainNumber(decade, locale)} – ${plainNumber(years.at(-1)!, locale)}`;
  const before = addMonths({ year, month, day: 1 }, -1);
  const after = addMonths({ year, month, day: 1 }, 1);
  const sides = {
    days: {
      names: [words.previousMonth, words.nextMonth],
      open: [
        cursor.slice(0, 7) > '0001-01' && isMonthOpen(before.year, before.month),
        cursor.slice(0, 7) < '9999-12' && isMonthOpen(after.year, after.month),
      ],
    },
    months: {
      names: [words.previousYear, words.nextYear],
      open: [areYearsOpen(year - 1, year - 1), areYearsOpen(year + 1, year + 1)],
    },
    years: {
      names: [words.previousYears, words.nextYears],
      open: [areYearsOpen(decade - YEARS, decade - 1), areYearsOpen(decade + YEARS, decade + 2 * YEARS - 1)],
    },
  }[page];
  const nextPage = ({ days: 'months', months: 'years', years: 'days' } as const)[page];
  const nextWord = { days: words.chooseMonth, months: words.chooseYear, years: words.chooseDay }[page];

  const spoken = useRef(title);
  useEffect(() => {
    if (spoken.current === title) return;
    spoken.current = title;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(title);
  }, [title]);

  const swallowed = useRef(false);
  const escape = webOnly({
    onKeyDown: (event: KeyPress) => {
      if (event.key !== 'Escape' || page === 'days') return;
      event.preventDefault();
      event.stopPropagation();
      swallowed.current = true;
      show('days');
    },
    onKeyUp: (event: KeyPress) => {
      if (event.key !== 'Escape' || !swallowed.current) return;
      swallowed.current = false;
      event.stopPropagation();
    },
  });

  const onKey = (event: KeyPress) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const side = { ArrowLeft: backward ? 1 : -1, ArrowRight: backward ? -1 : 1 }[event.key];
    const line = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    const leaf = { PageUp: -1, PageDown: 1 }[event.key];
    const edge = { Home: 0, End: 1 }[event.key];
    const to = (() => {
      if (page === 'days') {
        if (side) return addDays(at, side);
        if (line) return addDays(at, line * 7);
        if (leaf) return addMonths(at, leaf * (event.shiftKey ? 12 : 1));
        return edge === undefined ? null : edge ? weekEnd(at, first) : weekBegin(at, first);
      }
      const unit = page === 'months' ? 1 : 12;
      if (side) return addMonths(at, side * unit);
      if (line) return addMonths(at, line * WIDE * unit);
      if (leaf) return addMonths(at, leaf * span);
      if (edge === undefined) return null;
      const column = (page === 'months' ? month - 1 : year - decade) % WIDE;
      return addMonths(at, (edge ? WIDE - 1 - column : -column) * unit);
    })();
    if (!to) return;
    event.preventDefault();
    roving.aim();
    go(to);
  };

  const picked = readDate(value);
  const now = readDate(today)!;
  const cell = (
    key: string,
    look: { text: string; name: string; selected: boolean; now: boolean; disabled: boolean },
    onPick: () => void,
    stop: boolean,
  ) => <Cell key={key} id={`${page}${key}`} {...look} {...{ stop, roving, onPick }} nowName={words.today} />;

  const days = () => {
    const open = Array.from({ length: daysInMonth(year, month) }, (_, i) => writeDate({ year, month, day: i + 1 }));
    const stop = isClosed(cursor) ? open.find((date) => !isClosed(date)) : cursor;
    return (
      <>
        <Line>
          {WEEK.map((i) => {
            const weekday = ((first + i) % 7) as Weekday;
            return (
              <View
                key={i}
                {...(onWeb
                  ? webOnly({ role: 'columnheader', 'aria-label': weekdayName(weekday, locale, 'long') })
                  : { 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' })}
                style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, height: 28, justifyContent: 'center' }}
              >
                <Text muted align="center" numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>
                  {weekdayName(weekday, locale, 'short')}
                </Text>
              </View>
            );
          })}
        </Line>
        {monthWeeks(year, month, first).map((week, i) => (
          <Line key={i}>
            {week.map((date, column) => {
              if (!date) return <Gap key={column} />;
              const key = writeDate(date);
              const look = {
                text: plainNumber(date.day, locale),
                name: fullDate(date, locale),
                selected: key === value,
                now: key === today,
                disabled: isClosed(key),
              };
              return cell(key, look, () => pick(key), key === stop);
            })}
          </Line>
        ))}
      </>
    );
  };

  const months = () =>
    rowsOf(MONTHS, WIDE).map((row, i) => (
      <Line key={i}>
        {row.map((m) => {
          const look = {
            text: monthName(m, locale, 'short'),
            name: monthTitle(year, m, locale),
            selected: picked?.year === year && picked.month === m,
            now: now.year === year && now.month === m,
            disabled: disabled || !isMonthOpen(year, m),
          };
          const onPick = () => {
            go(addMonths(at, m - month));
            show('days');
          };
          return cell(String(m), look, onPick, m === month);
        })}
      </Line>
    ));

  const yearRows = () =>
    rowsOf(years, WIDE).map((row, i) => (
      <Line key={i}>
        {row.map((y) => {
          const text = plainNumber(y, locale);
          const look = {
            text,
            name: text,
            selected: picked?.year === y,
            now: now.year === y,
            disabled: disabled || !areYearsOpen(y, y),
          };
          const onPick = () => {
            go(addMonths(at, (y - year) * 12));
            show('months');
          };
          return cell(String(y), look, onPick, y === year);
        })}
      </Line>
    ));

  const step = (index: 0 | 1) => (
    <Button
      icon
      look="plain"
      aria-label={sides.names[index]}
      disabled={disabled || !sides.open[index]}
      onPress={() => go(addMonths(at, index ? span : -span))}
    >
      <Chevron back={(index === 0) !== backward} />
    </Button>
  );

  return (
    <View
      ref={box as never}
      role="group"
      aria-label={words.calendar}
      {...rest}
      {...escape}
      style={[{ gap: 4, width: '100%', maxWidth: 380, minWidth: 0 }, style]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {step(0)}
        <View aria-live="polite" style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, alignItems: 'center' }}>
          <Button look="plain" aria-label={`${title}, ${nextWord}`} disabled={disabled} onPress={() => show(nextPage)}>
            <Text weight={700} numberOfLines={1}>
              {title}
            </Text>
            <Icon size={16}>
              <Svg viewBox="0 0 24 24">
                <Path d={page === 'years' ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'} />
              </Svg>
            </Icon>
          </Button>
        </View>
        {step(1)}
      </View>
      <View style={{ minHeight: 28 + 6 * 44 }}>
        <Grid label={title} onKey={onKey}>
          {page === 'days' ? days() : page === 'months' ? months() : yearRows()}
        </Grid>
      </View>
    </View>
  );
}
