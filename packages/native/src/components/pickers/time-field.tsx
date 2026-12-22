import { useState } from 'react';
import type { ReactElement } from 'react';
import { useValue } from '../controls/value';
import type { Insets } from '../overlays/overlay';
import { Clock } from './clock';
import { clockOf, timeText } from './locale';
import { PickerIcon, Popup } from './popup';
import { minuteList, nearestTime, readTime, writeTime } from './times';
import type { TimeParts } from './times';
import { Trigger } from './trigger';
import type { TriggerLook } from './trigger';
import { wordsOf } from './words';
import type { PickerLabels } from './words';

export interface TimeFieldProps extends TriggerLook {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  min?: string | undefined;
  max?: string | undefined;
  step?: number | undefined;
  clock?: 12 | 24 | undefined;
  locale?: string | undefined;
  labels?: Partial<PickerLabels> | undefined;
  insets?: Insets | undefined;
}

export function TimeField(props: TimeFieldProps): ReactElement {
  const { value, defaultValue = '', onValueChange, min, max, step = 5, clock, locale, labels, ...others } = props;
  const { insets, ...look } = others;
  const [now, change] = useValue(value, defaultValue, onValueChange);
  const [draft, setDraft] = useState<TimeParts | null>(null);
  const [open, setOpen] = useState(false);
  const words = wordsOf(labels);
  const face = clock ?? clockOf(locale);
  const time = readTime(now);
  const finish = (next: string) => {
    setOpen(false);
    if (next !== now) change(next);
  };
  const start = () => {
    const wall = new Date();
    const at = { hours: wall.getHours(), minutes: wall.getMinutes() };
    setDraft(time ?? nearestTime(at, minuteList(step), { min, max }) ?? at);
    setOpen(true);
  };
  const done = () => draft && finish(writeTime(draft));
  return (
    <>
      <Trigger
        {...look}
        text={time ? timeText(time, locale, face) : ''}
        hint={words.chooseTime}
        clear={words.clear}
        icon={<PickerIcon name="time" />}
        open={open}
        onOpen={start}
        onClear={() => finish('')}
      />
      <Popup
        open={open}
        title={words.chooseTime}
        words={words}
        insets={insets}
        onClose={() => setOpen(false)}
        onDone={done}
      >
        {draft && (
          <Clock value={draft} onChange={setDraft} onDone={done} clock={face} {...{ step, min, max, locale, words }} />
        )}
      </Popup>
    </>
  );
}
