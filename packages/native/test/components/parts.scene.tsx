import { useState } from 'react';
import {
  Button,
  Card,
  Divider,
  Donut,
  Field,
  FileInput,
  Kbd,
  Menu,
  MenuGroup,
  MenuItem,
  Notifications,
  Progress,
  Row,
  Select,
  Tabs,
  Text,
  useNotifications,
} from '../../src/components/index';
import type { PickedFile, SelectOption } from '../../src/components/index';
import { log, mount } from './mount';

const TONES = ['a', 'b', 'c', 'd'] as const;
const FILES: readonly PickedFile[] = [
  { name: 'report.pdf', size: 1200 },
  { name: 'photo.jpg', size: 3400 },
];
const LONG = 'Donaudampfschifffahrtsgesellschaftskapitän saves the whole family budget for the next month';

const TABS = [
  { id: 'day', label: 'Day', content: 'Day panel' },
  { id: 'week', label: 'The whole week', content: 'Week panel' },
  { id: 'off', label: 'Off', content: 'Off panel', disabled: true },
  { id: 'year', label: 'Year', content: 'Year panel' },
] as const;

const Verticals = () => (
  <>
    <Tabs label="Period" items={TABS} vertical onSelectedChange={(id) => log(id)} testID="vertical" />
    <Tabs label="Line" items={TABS} vertical look="line" defaultSelected="week" testID="line" />
    <Tabs label="Flat" items={TABS} testID="flat" />
  </>
);

const Labels = () => (
  <>
    <Divider label="or" testID="divider" />
    <Divider label={LONG} testID="long" />
    <Progress label={<Text>Left</Text>} value={40} />
    <Row>
      <Kbd testID="ctrl">Ctrl</Kbd>
      <Kbd testID="k">K</Kbd>
      <Button>
        Save <Kbd>S</Kbd>
      </Button>
    </Row>
    <Donut
      data={[
        { label: 'One', value: 1 },
        { label: 'Two', value: 2 },
      ]}
      caption="Shares"
      scale="s"
    />
  </>
);

function Files() {
  const [fail, setFail] = useState(false);
  const [one, setOne] = useState<readonly PickedFile[]>([]);
  return (
    <>
      <Field label="Receipt" hint="A picture or a document">
        <FileInput
          required
          testID="one"
          value={one}
          onValueChange={(files) => {
            log(files.map(({ name }) => name).join());
            setOne(files);
          }}
          pick={async ({ multiple }) => {
            log(`pick ${multiple}`);
            if (fail) throw new Error('No access');
            await new Promise((done) => Object.assign(globalThis, { finish: done }));
            return FILES;
          }}
          onPickError={(error) => log((error as Error).message)}
        />
      </Field>
      <Field label="Photos">
        <FileInput multiple look="drop" pick={() => FILES} testID="many" />
      </Field>
      <FileInput
        testID="sized"
        pick={() => null}
        defaultValue={FILES.slice(0, 1)}
        format={(file) => `${file.name}, ${file.size} bytes`}
      />
      <Field label="Wrong" error="Choose a file">
        <FileInput pick={() => null} testID="wrong" />
      </Field>
      <FileInput
        disabled
        pick={() => (log('never'), null)}
        aria-label="Off"
        words={{ choose: 'Обрати', none: 'Немає' }}
      />
      <Button onPress={() => setFail(true)}>Fail</Button>
      <FileInput pick={() => null} defaultValue={[{ name: LONG }]} testID="long" aria-label="Long" />
    </>
  );
}

type Fruit = 'apple' | 'pear' | 'plum' | 'kale' | 'leek';
const GROUPS: readonly SelectOption<Fruit>[] = [
  { value: 'apple', label: 'Apple', group: 'Fruit' },
  { value: 'pear', label: 'Pear', group: 'Fruit' },
  { value: 'kale', label: 'Kale', group: 'Greens' },
  { value: 'leek', label: 'Leek', group: 'Greens', disabled: true },
];

const Selects = () => (
  <>
    <Field label="Order">
      <Select
        options={[
          { value: 'new', label: 'New first' },
          { value: 'old', label: 'Old first' },
          'separator',
          { value: 'own', label: 'My order' },
        ]}
        defaultValue="old"
        testID="order"
        onValueChange={(value: 'new' | 'old' | 'own') => log(value)}
      />
    </Field>
    <Field label="Food">
      <Select options={GROUPS} testID="food" onValueChange={(value: Fruit) => log(value)} />
    </Field>
    <Field label="Basket">
      <Select
        multiple
        options={GROUPS}
        defaultValue={['kale']}
        placeholder="Nothing"
        testID="basket"
        onValueChange={(values: Fruit[]) => log(values.join())}
      />
    </Field>
    <Row>
      <Menu label="Note" look="float" trigger={<Button>Menu</Button>} side="end">
        <MenuItem onPress={() => log('open')}>Open</MenuItem>
        <MenuGroup label={<Text>Sort</Text>}>
          <MenuItem>By name</MenuItem>
        </MenuGroup>
      </Menu>
    </Row>
  </>
);

function Toaster() {
  const { show } = useNotifications();
  const [count, setCount] = useState(1);
  const add = () => {
    show({ title: `Note ${count}`, text: Array(6).fill(LONG).join(' ') });
    setCount(count + 1);
  };
  return <Button onPress={add}>Add</Button>;
}

const Tall = () => (
  <Notifications max={4}>
    <Toaster />
  </Notifications>
);

mount({
  verticals: Verticals,
  labels: Labels,
  files: Files,
  selects: Selects,
  tall: Tall,
  themed: () => (
    <>
      <Verticals />
      <Labels />
      <Files />
    </>
  ),
  cards: () => (
    <>
      {TONES.map((tone) => (
        <Card key={tone} tone={tone}>
          <Divider label="or" />
          <Kbd>Ctrl</Kbd>
          <FileInput pick={() => null} aria-label={tone} />
          <FileInput pick={() => null} aria-label={`Toned ${tone}`} tone={tone} look="drop" />
          <Tabs label={tone} items={TABS} vertical />
        </Card>
      ))}
    </>
  ),
});
