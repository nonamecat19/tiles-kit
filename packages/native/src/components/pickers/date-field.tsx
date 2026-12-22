import { useState } from 'react';
import type { ReactElement } from 'react';
import { useValue } from '../controls/value';
import type { Insets } from '../overlays/overlay';
import { Calendar } from './calendar';
import type { CalendarProps } from './calendar';
import { readDate } from './dates';
import { dateText } from './locale';
import { PickerIcon, Popup } from './popup';
import { Trigger } from './trigger';
import type { TriggerLook } from './trigger';
import { wordsOf } from './words';

type Shared =
  'value' | 'defaultValue' | 'onValueChange' | 'min' | 'max' | 'isDisabled' | 'locale' | 'weekStart' | 'labels';

export interface DateFieldProps extends TriggerLook, Pick<CalendarProps, Shared> {
  format?: Intl.DateTimeFormatOptions | ((value: string) => string) | undefined;
  insets?: Insets | undefined;
}

export function DateField(props: DateFieldProps): ReactElement {
  const { value, defaultValue = '', onValueChange, min, max, isDisabled, locale, weekStart, labels, ...others } = props;
  const { format, insets, ...look } = others;
  const [now, change] = useValue(value, defaultValue, onValueChange);
  const [open, setOpen] = useState(false);
  const words = wordsOf(labels);
  const date = readDate(now);
  const text = !date ? '' : typeof format === 'function' ? format(now) : dateText(date, locale, format);
  const finish = (next: string) => {
    setOpen(false);
    if (next !== now) change(next);
  };
  return (
    <>
      <Trigger
        {...look}
        text={text}
        hint={words.chooseDate}
        clear={words.clear}
        icon={<PickerIcon name="date" />}
        open={open}
        onOpen={() => setOpen(true)}
        onClear={() => finish('')}
      />
      <Popup open={open} title={words.chooseDate} words={words} insets={insets} onClose={() => setOpen(false)}>
        <Calendar
          value={now}
          onValueChange={finish}
          {...{ min, max, isDisabled, locale, weekStart, labels }}
          autoFocus
        />
      </Popup>
    </>
  );
}
