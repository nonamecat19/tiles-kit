import { useState } from 'react';
import type { ReactNode } from 'react';
import { Card, DateField, TimeField } from '../../src/components/index';
import type { DateFieldProps, TimeFieldProps } from '../../src/components/index';
import { Field } from '../../src/components/controls/field';
import { log, mount } from './mount';

function Held<P extends { value?: string | undefined; onValueChange?: ((value: string) => void) | undefined }>({
  start,
  children,
}: {
  start: string;
  children: (held: Pick<P, 'value' | 'onValueChange'>) => ReactNode;
}) {
  const [value, setValue] = useState(start);
  const onValueChange = (next: string) => {
    log(next === '' ? 'empty' : next);
    setValue(next);
  };
  return children({ value, onValueChange } as Pick<P, 'value' | 'onValueChange'>);
}

const Day = ({ start = '2026-12-10', ...props }: { start?: string } & DateFieldProps) => (
  <Held<DateFieldProps> start={start}>{(held) => <DateField locale="en-GB" {...props} {...held} />}</Held>
);
const Hour = ({ start = '14:30', ...props }: { start?: string } & TimeFieldProps) => (
  <Held<TimeFieldProps> start={start}>{(held) => <TimeField locale="en-GB" {...props} {...held} />}</Held>
);

const Form = () => (
  <>
    <Field label="Due date" hint="The last day to pay">
      <Day />
    </Field>
    <Field label="Reminder" error="Choose an earlier time">
      <Hour required />
    </Field>
    <Field label="Birthday">
      <Day start="" />
    </Field>
    <Field label="Closed">
      <Day disabled />
    </Field>
    <Card tone="b">
      <Field label="In a card">
        <Hour locale="en-US" />
      </Field>
    </Card>
  </>
);

mount({
  form: Form,
  date: () => (
    <Field label="Due date">
      <Day />
    </Field>
  ),
  time: () => (
    <Field label="Reminder">
      <Hour />
    </Field>
  ),
  twelve: () => <Hour aria-label="Alarm" locale="en-US" min="08:15" max="18:00" step={15} start="09:07" />,
  blank: () => <TimeField aria-label="Start" min="10:00" max="10:20" onValueChange={log} locale="en-GB" />,
  words: () => (
    <Day
      aria-label="Дата"
      locale="uk"
      labels={{ chooseDate: 'Оберіть дату', cancel: 'Скасувати', clear: 'Очистити' }}
      placeholder="Ще не обрано"
      start=""
    />
  ),
});
