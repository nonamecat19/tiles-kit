import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, View } from 'react-native';
import type { HostInstance } from 'react-native';
import { TARGET } from '../controls/pressable';
import { Text } from '../text/text';
import { onWeb, webOnly } from '../web';
import { Cell } from './cells';
import { halfName, plainNumber, timeText } from './locale';
import { useBackward, useRoving } from './roving';
import type { KeyPress, Roving } from './roving';
import { isHourOpen, minuteList, nearestTime } from './times';
import type { TimeLimits, TimeParts } from './times';
import type { PickerLabels } from './words';

export interface ClockProps extends TimeLimits {
  value: TimeParts;
  onChange: (value: TimeParts) => void;
  onDone: () => void;
  step: number;
  clock: 12 | 24;
  locale: string | undefined;
  words: PickerLabels;
}

interface Option {
  value: number;
  text: string;
  shown: number | null;
  open: boolean;
}

interface ColumnProps {
  name: string;
  options: readonly Option[];
  value: number;
  roving: Roving;
  onPick: (value: number) => void;
  onSide: (by: 1 | -1) => void;
  onDone: () => void;
}

const SHOWN = 5;
const PAUSE = 1000;
const HALVES = [0, 1] as const;

function Column({ name, options, value, roving, onPick, onSide, onDone }: ColumnProps) {
  const list = useRef<{ scrollTo(to: { y: number; animated: boolean }): void } | null>(null);
  const typed = useRef({ digits: '', at: 0 });
  const index = options.findIndex((option) => option.value === value);
  const reach = () => list.current?.scrollTo({ y: Math.max(0, (index - (SHOWN - 1) / 2) * TARGET), animated: false });
  const latest = useRef(reach);
  useEffect(() => {
    latest.current = reach;
  });
  useEffect(() => latest.current(), [index]);

  const choose = (option: Option | undefined) => {
    if (!option?.open) return;
    roving.aim();
    onPick(option.value);
  };
  const type = (digit: string) => {
    const now = Date.now();
    const before = now - typed.current.at < PAUSE ? typed.current.digits : '';
    const find = (digits: string) => options.find(({ shown, open }) => open && shown === Number(digits));
    const digits = find(before + digit) ? before + digit : digit;
    typed.current = { digits, at: now };
    choose(find(digits));
  };
  const onKey = (event: KeyPress) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const open = options.filter((option) => option.open);
    const at = open.findIndex((option) => option.value === value);
    const turn = (by: number) => choose(open[(at + by + open.length) % open.length]);
    const act = {
      ArrowUp: () => turn(-1),
      ArrowDown: () => turn(1),
      Home: () => choose(open[0]),
      End: () => choose(open.at(-1)),
      ArrowLeft: () => onSide(-1),
      ArrowRight: () => onSide(1),
    }[event.key];
    if (!act && !/^\d$/.test(event.key)) return;
    event.preventDefault();
    if (act) act();
    else type(event.key);
  };
  return (
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, maxWidth: 112, gap: 4 }}>
      <Text scale="s" muted align="center" numberOfLines={1} aria-hidden>
        {name}
      </Text>
      <ScrollView
        ref={list as never}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        onLayout={reach}
        onContentSizeChange={reach}
        style={{ height: SHOWN * TARGET, flexGrow: 0 }}
      >
        <View
          role={(onWeb ? 'listbox' : 'radiogroup') as 'radiogroup'}
          aria-label={name}
          {...webOnly({
            onKeyDown: onKey,
            onKeyDownCapture: (event: KeyPress) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              event.stopPropagation();
              onDone();
            },
          })}
        >
          {options.map((option) => (
            <Cell
              key={option.value}
              id={`${name}${option.value}`}
              text={option.text}
              name={option.text}
              selected={option.value === value}
              now={false}
              nowName=""
              disabled={!option.open}
              stop={option.value === value}
              roving={roving}
              option
              onPick={() => choose(option)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export function Clock({ value, onChange, onDone, step, clock, locale, words, min, max }: ClockProps): ReactElement {
  const box = useRef<HostInstance>(null);
  const backward = useBackward(box);
  const limits = { min, max };
  const minutes = minuteList(step, value.minutes);
  const half = value.hours < 12 ? 0 : 1;
  const isOpen = (hours: number) => isHourOpen(hours, minutes, limits);
  const set = (hours: number, minute = value.minutes) => {
    const next = nearestTime({ hours, minutes: minute }, minutes, limits);
    if (next) onChange(next);
  };
  const hours = Array.from({ length: clock }, (_, i): Option => {
    const hour = clock === 24 ? i : half * 12 + i;
    const shown = clock === 24 ? i : i || 12;
    return { value: hour, text: plainNumber(shown, locale, clock === 24 ? 2 : 1), shown, open: isOpen(hour) };
  });
  const columns: Omit<ColumnProps, 'roving' | 'onSide' | 'onDone'>[] = [
    { name: words.hours, options: hours, value: value.hours, onPick: (hour) => set(hour) },
    {
      name: words.minutes,
      options: minutes.map((minute) => ({
        value: minute,
        text: plainNumber(minute, locale, 2),
        shown: minute,
        open: isHourOpen(value.hours, [minute], limits),
      })),
      value: value.minutes,
      onPick: (minute) => set(value.hours, minute),
    },
  ];
  if (clock === 12)
    columns.push({
      name: words.half,
      options: HALVES.map((part) => ({
        value: part,
        text: (part ? words.pm : words.am) ?? halfName(part ? 'pm' : 'am', locale),
        shown: null,
        open: Array.from({ length: 12 }, (_, i) => part * 12 + i).some(isOpen),
      })),
      value: half,
      onPick: (part) => set(part * 12 + (value.hours % 12)),
    });
  const active = useRef(0);
  const ids = columns.map(({ name, value: now }) => `${name}${now}`);
  const roving = useRoving(() => ids[active.current]!, true);
  return (
    <View ref={box as never} style={{ gap: 12, alignSelf: 'stretch' }}>
      <View aria-live="polite">
        <Text num align="center" style={{ fontSize: 32, lineHeight: 40 }}>
          {timeText(value, locale, clock)}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, alignSelf: 'stretch' }}>
        {columns.map((column, i) => (
          <Column
            key={i}
            {...column}
            roving={{
              ref: roving.ref,
              aim: () => {
                active.current = i;
                roving.aim();
              },
            }}
            onSide={(by) => {
              active.current = Math.min(columns.length - 1, Math.max(0, i + (backward ? -by : by)));
              roving.focus();
            }}
            onDone={onDone}
          />
        ))}
      </View>
    </View>
  );
}
