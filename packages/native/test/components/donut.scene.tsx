import { useState } from 'react';
import { Card, Donut, Text } from '../../src/components/index';
import { log, mount } from './mount';

const MONTH = [
  { label: 'Groceries', value: 420 },
  { label: 'Rent', value: 900 },
  { label: 'Transport', value: 130 },
  { label: 'Health', value: 75 },
  { label: 'Fun', value: 210 },
  { label: 'School', value: 160 },
  { label: 'Clothes', value: 95 },
  { label: 'Other', value: 60 },
];
const ODD = [
  { label: 'Good', value: 30 },
  { label: 'Zero', value: 0 },
  { label: 'Minus', value: -10 },
  { label: 'Unknown', value: null },
  { label: 'NaN', value: NaN },
  { label: 'Rest', value: 10 },
];
const TONED = (['a', 'b', 'c', 'd'] as const).map((tone, i) => ({ label: `Tone ${tone}`, value: 4 - i, tone }));

const Gallery = () => (
  <>
    <Donut data={MONTH} label="Spending" center={{ value: '2 050', label: 'December' }} selected={1} />
    <Donut data={TONED} label="Tones" look="pie" scale="s" />
    <Card tone="b">
      <Donut data={MONTH.slice(0, 5)} label="In a card" scale="s" center={{ value: '1 735' }} />
    </Card>
  </>
);

function Pick({ legend = true }: { legend?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  return (
    <Donut
      data={MONTH.slice(0, 3)}
      label="Spending"
      testID="donut"
      {...{ legend }}
      selected={at}
      onSelect={(item, index) => {
        log(`${item.label} ${index}`);
        setAt(index);
      }}
    />
  );
}

mount({
  gallery: Gallery,
  pick: () => <Pick />,
  spots: () => <Pick legend={false} />,
  odd: () => <Donut data={ODD} label="Odd" format={{ style: 'currency', currency: 'EUR' }} locale="de-DE" />,
  one: () => <Donut data={[{ label: 'All', value: 5 }]} label="One" />,
  zero: () => <Donut data={[{ label: 'None', value: 0 }]} label="Zero" empty="Nothing yet" />,
  none: () => <Donut data={[]} label="Nothing" legend={false} />,
  loose: () => <Donut data={ODD} label="Loose" legend={false} locale="en" />,
  accent: () => (
    <Card tone="b">
      <Donut data={MONTH.slice(0, 3)} label="On the accent" scale="s" />
    </Card>
  ),
  alone: () => (
    <>
      <Donut data={MONTH.slice(0, 2)} label="Alone" legend={false} center={{ value: '1 320', label: 'EUR' }} />
      <Text>After</Text>
    </>
  ),
  money: () => <Donut data={MONTH.slice(0, 2)} label="Split" center={{ value: '1 284 UAH' }} testID="money" />,
  long: () => (
    <Donut
      data={[
        { label: 'Donaudampfschifffahrtsgesellschaft and more', value: 1234567 },
        { label: 'Short', value: 2 },
      ]}
      label="Long"
      scale="l"
    />
  ),
});
