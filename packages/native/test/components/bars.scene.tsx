import { useState } from 'react';
import { Bars, Button, Card, Dialog, Text } from '../../src/components/index';
import { log, mount } from './mount';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'].map((label, i) => ({
  label,
  value: [420, 380, 910, 640, 130, 505, 470][i]!,
}));
const ODD = [
  { label: 'Good', value: 30 },
  { label: 'Zero', value: 0 },
  { label: 'Minus', value: -20 },
  { label: 'Unknown', value: null },
];
const LONG = [
  { label: 'Donaudampfschifffahrtsgesellschaft', value: 1234567 },
  { label: 'Short', value: 20000 },
];
const DAYS = Array.from({ length: 31 }, (_, i) => ({ label: `Day ${i + 1}`, value: 10 + ((i * 7) % 23) }));

const Gallery = () => (
  <>
    <Bars data={MONTHS} label="Spending" highlight="last" grid mark={{ label: 'Limit', value: 800 }} labels="all" />
    <Bars data={MONTHS.slice(0, 4)} label="Rows" look="rows" highlight={2} grid mark={{ label: 'Limit', value: 700 }} />
    {(['a', 'b', 'c', 'd'] as const).map((tone) => (
      <Card key={tone} tone={tone}>
        <Bars data={MONTHS.slice(0, 4)} label={`Card ${tone}`} scale="s" highlight="max" labels="all" />
      </Card>
    ))}
  </>
);

function Pick({ look }: { look?: 'rows' }) {
  const [at, setAt] = useState<number | null>(null);
  return (
    <Bars
      data={MONTHS.slice(0, 4)}
      label="Pick"
      {...(look && { look })}
      highlight={at}
      onSelect={(item, index) => {
        log(`${item.label} ${index}`);
        setAt(index);
      }}
    />
  );
}

function Changing() {
  const [value, setValue] = useState(20);
  return (
    <>
      <Bars data={[{ label: 'One', value }]} label="Changing" min={-100} max={100} />
      <Button onPress={() => setValue(80)}>More</Button>
      <Button onPress={() => setValue(-50)}>Below</Button>
    </>
  );
}

function InDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setOpen(true)}>Open</Button>
      <Dialog open={open} onClose={() => log('closed')} title="Chart">
        <Bars data={ODD} label="In a dialog" />
      </Dialog>
    </>
  );
}

mount({
  gallery: Gallery,
  plain: () => (
    <>
      <Bars data={MONTHS} label="Plain" format={{ style: 'currency', currency: 'EUR' }} short={(value) => `${value}`} />
      <Text>After</Text>
    </>
  ),
  odd: () => <Bars data={ODD} label="Odd" labels="all" />,
  oddRows: () => <Bars data={ODD} label="Odd" look="rows" />,
  grid: () => <Bars data={MONTHS} label="Grid" grid mark={{ label: 'Limit', value: 800 }} />,
  pick: () => <Pick />,
  pickRows: () => <Pick look="rows" />,
  none: () => <Bars data={[]} aria-label="Nothing" empty="Nothing yet" />,
  sizes: () => (
    <>
      {(['s', 'm', 'l'] as const).map((scale) => (
        <Bars key={scale} data={MONTHS} aria-label={`Size ${scale}`} {...{ scale }} />
      ))}
    </>
  ),
  long: () => <Bars data={LONG} label="Long" />,
  longRows: () => <Bars data={LONG} label="Long" look="rows" />,
  days: () => <Bars data={DAYS} label="Days" />,
  changing: Changing,
  dialog: InDialog,
});
