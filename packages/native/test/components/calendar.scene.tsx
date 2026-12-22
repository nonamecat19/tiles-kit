import { useState } from 'react';
import { Calendar, Card } from '../../src/components/index';
import type { CalendarProps } from '../../src/components/index';
import { log, mount } from './mount';

function Held({ start = '2026-12-10', ...props }: { start?: string } & CalendarProps) {
  const [value, setValue] = useState(start);
  return (
    <Calendar
      locale="en-GB"
      {...props}
      value={value}
      onValueChange={(next) => {
        log(next);
        setValue(next);
      }}
    />
  );
}

mount({
  plain: () => <Held />,
  limits: () => (
    <Held min="2026-12-07" max="2027-01-15" isDisabled={(date) => date.endsWith('-12') || date.endsWith('-25')} />
  ),
  uk: () => <Held locale="uk" labels={{ previousMonth: 'Попередній місяць', nextMonth: 'Наступний місяць' }} />,
  us: () => <Held locale="en-US" />,
  arabic: () => <Held locale="ar-EG" />,
  free: () => <Calendar defaultValue="2028-02-29" locale="en-GB" onValueChange={log} />,
  today: () => <Calendar locale="en-GB" />,
  off: () => <Held disabled />,
  gallery: () => (
    <>
      <Held start="2026-12-10" />
      <Card tone="a">
        <Held start="2026-12-24" min="2026-12-05" />
      </Card>
    </>
  ),
});
