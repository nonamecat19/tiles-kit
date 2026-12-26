import { useState } from 'react';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import {
  Card,
  Checkbox,
  Chip,
  Choices,
  Field,
  Input,
  Radio,
  Range,
  Rating,
  Row,
  Search,
  Select,
  Slider,
  Stack,
  Stepper,
  Switch,
  Tags,
  Text,
  Textarea,
} from '../../src/components/index';
import { log, mount } from './mount';

const FRUIT = [
  { value: 'apple', label: 'Apple', note: 'Red or green' },
  { value: 'banana', label: 'Banana' },
  { value: 'berry', label: 'Berry', disabled: true },
  { value: 'cherry', label: 'Cherry' },
] as const;
const MARKS = [{ value: 0, label: 'Low' }, { value: 50 }, { value: 100, label: 'High' }];

const Column = ({ children }: { children: ReactNode }) => <View style={{ width: 340, gap: 14 }}>{children}</View>;

const Gallery = () => (
  <Row wrap align="start" gap={24}>
    <Column>
      <Field label="Name" hint="As in the passport">
        <Input placeholder="Ann" required />
      </Field>
      <Field label="Email" error="Write a full address">
        <Input defaultValue="ann@" inputMode="email" />
      </Field>
      <Field label="Password">
        <Input defaultValue="secret" reveal="Show" secureTextEntry />
      </Field>
      <Input aria-label="Amount" defaultValue="1 200" before="UAH" after=".00" />
      <Input aria-label="Read only" defaultValue="Read only" readOnly />
      <Input aria-label="Off" defaultValue="Disabled" disabled />
      <Input aria-label="Toned" defaultValue="Tone b" tone="b" scale="s" />
      <Field label="Comment">
        <Textarea defaultValue={'Two\nlines'} max={5} count />
      </Field>
      <Search aria-label="Find" defaultValue="milk" />
      <Field label="Fruit">
        <Select options={FRUIT} defaultValue="apple" />
      </Field>
      <Select aria-label="Other" options={FRUIT} placeholder="Choose one" tone="c" />
    </Column>
    <Column>
      <Checkbox defaultChecked hint="Every Monday">
        Send a report
      </Checkbox>
      <Checkbox required>I agree</Checkbox>
      <Checkbox indeterminate>Some of them</Checkbox>
      <Switch defaultChecked>Heating</Switch>
      <Switch hint="Only at night">Quiet mode</Switch>
      <Choices legend="Plan" defaultValue="year" error="Choose a plan">
        <Radio value="month">Every month</Radio>
        <Radio value="year" hint="Two months are free">
          Every year
        </Radio>
      </Choices>
      <Choices legend="View" look="segments" defaultValue="week">
        <Radio value="day">Day</Radio>
        <Radio value="week">Week</Radio>
        <Radio value="month">Month</Radio>
      </Choices>
      <Row wrap>
        <Chip>Plain</Chip>
        <Chip tone="a">Tone a</Chip>
        <Chip pressed>On</Chip>
        <Chip pressed={false}>Off</Chip>
        <Chip tone="b" pressed scale="l">
          Tone b
        </Chip>
        <Chip onRemove={() => {}} removeLabel="Remove milk" scale="s">
          Milk
        </Chip>
      </Row>
    </Column>
    <Column>
      <Field label="Volume">
        <Slider defaultValue={30} format={(v) => `${v} %`} marks={MARKS} />
      </Field>
      <Slider aria-label="Off" defaultValue={70} disabled scale="s" />
      <Field label="Price">
        <Range defaultValue={[20, 70]} />
      </Field>
      <Field label="Guests">
        <Stepper defaultValue={2} min={1} max={9} />
      </Field>
      <Field label="Labels">
        <Tags defaultValue={['home', 'family budget']} placeholder="Add" />
      </Field>
      <Field label="Score">
        <Rating defaultValue={3} />
      </Field>
      <Rating value={3.5} readOnly aria-label="Average" />
      <Card tone="a" title="In a tile">
        <Input aria-label="In a tile" defaultValue="Text" />
        <Checkbox defaultChecked>Checked</Checkbox>
        <Switch defaultChecked>On</Switch>
        <Slider aria-label="Tile slider" defaultValue={40} />
        <Row wrap>
          <Chip pressed>Chosen</Chip>
          <Chip>Not</Chip>
        </Row>
        <Choices legend="Size" hideLegend look="segments" wide defaultValue="s">
          <Radio value="s">Small</Radio>
          <Radio value="l">Large</Radio>
        </Choices>
      </Card>
    </Column>
  </Row>
);

const Texts = () => {
  const [error, setError] = useState<string | null>(null);
  const [kept, setKept] = useState('fixed');
  return (
    <Stack>
      <Field label="Name" hint="As in the passport" error={error}>
        <Input
          testID="name"
          required
          onChangeText={(text) => {
            log(`name ${text}`);
            setError(text === '' ? 'Write a name' : null);
          }}
        />
      </Field>
      <Input aria-label="Kept" value={kept} onChangeText={(text) => text.length < 8 && setKept(text)} />
      <Input aria-label="Off" defaultValue="x" disabled />
      <Input aria-label="Read" defaultValue="x" readOnly />
      <Field label="Password">
        <Input reveal="Show" defaultValue="secret" />
      </Field>
      <Field label="Comment">
        <Textarea max={5} count rows={2} />
      </Field>
      <Search aria-label="Find" onChangeText={(text) => log(`find ${text}`)} onClear={() => log('clear')} />
      <Search aria-label="Find off" defaultValue="x" disabled />
    </Stack>
  );
};

const Toggles = () => {
  const [kept, setKept] = useState(false);
  return (
    <Stack>
      <Checkbox hint="Every Monday" onValueChange={(on) => log(`report ${on}`)}>
        Send a report
      </Checkbox>
      <Checkbox checked={kept} onValueChange={(on) => log(`stuck ${on}`)}>
        Stuck
      </Checkbox>
      <Checkbox indeterminate onValueChange={() => setKept(true)}>
        Some
      </Checkbox>
      <Checkbox disabled onValueChange={() => log('off')}>
        Off
      </Checkbox>
      <Checkbox aria-label="Bare" required aria-invalid />
      <Switch onValueChange={(on) => log(`heating ${on}`)}>Heating</Switch>
      <Switch disabled>Off switch</Switch>
      <Choices legend="Plan" hint="You can change it" onValueChange={(value) => log(`plan ${value}`)} required>
        <Radio value="day">Day</Radio>
        <Radio value="week" disabled>
          Week
        </Radio>
        <Radio value="month">Month</Radio>
      </Choices>
      <Choices legend="Wrong" error="Choose one" disabled hideLegend>
        <Radio value="one">One</Radio>
      </Choices>
      <Choices legend="View" look="segments" defaultValue="grid" onValueChange={(value) => log(`view ${value}`)}>
        <Radio value="list">List</Radio>
        <Radio value="grid">Grid</Radio>
      </Choices>
      <Choices legend="Alerts" error="Choose a way">
        <Checkbox>By mail</Checkbox>
        <Switch>At night</Switch>
      </Choices>
      <Choices legend="Days" look="segments">
        <Checkbox>Mon</Checkbox>
        <Checkbox defaultChecked>Tue</Checkbox>
      </Choices>
    </Stack>
  );
};

const Chips = () => {
  const [on, setOn] = useState(false);
  return (
    <Row wrap>
      <Chip testID="plain">Plain</Chip>
      <Chip pressed={on} onPress={() => setOn(!on)}>
        Vegan
      </Chip>
      <Chip pressed={false} disabled onPress={() => log('off')}>
        Off
      </Chip>
      <Chip onRemove={() => log('remove')} removeLabel="Remove milk" testID="milk">
        Milk
      </Chip>
      <Chip onRemove={() => log('off')} removeLabel="Remove tea" disabled>
        Tea
      </Chip>
    </Row>
  );
};

const Numbers = () => {
  const [kept, setKept] = useState<number | null>(5);
  return (
    <Stack>
      <Field label="Volume" hint="In percent">
        <Slider
          testID="volume"
          defaultValue={30}
          step={5}
          format={(v) => `${v} %`}
          marks={MARKS}
          onValueChange={(value) => log(`volume ${value}`)}
        />
      </Field>
      <Slider aria-label="Off" testID="off" defaultValue={70} disabled onValueChange={() => log('off')} />
      <Slider aria-label="Fine" defaultValue={0.5} min={0} max={1} step="any" testID="fine" />
      <Field label="Price">
        <Range
          testID="price"
          defaultValue={[20, 70]}
          gap={10}
          onValueChange={(value) => log(`price ${value.join('-')}`)}
        />
      </Field>
      <Field label="Guests">
        <Stepper defaultValue={2} min={1} max={4} onValueChange={(value) => log(`guests ${value}`)} />
      </Field>
      <Stepper aria-label="Kept" value={kept} step={0.5} onValueChange={setKept} words={{ more: 'Add' }} />
      <Stepper aria-label="Off stepper" defaultValue={1} disabled />
      <Field label="Score">
        <Rating empty="No score" onValueChange={(value) => log(`score ${value}`)} />
      </Field>
      <Rating aria-label="Off score" defaultValue={2} disabled onValueChange={() => log('off')} />
      <Rating value={3.5} readOnly aria-label="Average" />
    </Stack>
  );
};

const Scrolling = () => (
  <View>
    <Slider aria-label="Page" defaultValue={50} onValueChange={(value) => log(String(value))} />
    <View style={{ height: 3000 }} />
  </View>
);

const Corner = () => (
  <View style={{ width: 300, alignSelf: 'flex-start' }}>
    <Select aria-label="Corner" options={FRUIT} testID="corner" />
  </View>
);

const Lists = () => {
  const [kept, setKept] = useState<string[]>(['a']);
  return (
    <Stack>
      <Field label="Fruit" hint="One of them">
        <Select testID="fruit" options={FRUIT} onValueChange={(value) => log(`fruit ${value}`)} placeholder="Choose" />
      </Field>
      <Select aria-label="Off" options={FRUIT} disabled defaultValue="banana" />
      <Field label="Labels">
        <Tags defaultValue={['home']} placeholder="Add" onValueChange={(all) => log(`tags ${all.join('|')}`)} />
      </Field>
      <Tags aria-label="Kept" value={kept} onValueChange={(all) => setKept(all.slice(0, 2))} />
      <Tags aria-label="Off tags" defaultValue={['x']} disabled />
    </Stack>
  );
};

const LONG = 'Donaudampfschifffahrtsgesellschaftskapitän saves the whole family budget for the next month';

const Long = () => (
  <Stack>
    <Field label={LONG} hint={LONG} error={LONG}>
      <Input defaultValue={LONG} before="UAH" reveal="Show" />
    </Field>
    <Field label={LONG}>
      <Select options={[{ value: 'a', label: LONG }]} defaultValue="a" />
    </Field>
    <Checkbox hint={LONG}>{LONG}</Checkbox>
    <Switch>{LONG}</Switch>
    <Choices legend={LONG} look="segments" wide>
      <Radio value="a">{LONG}</Radio>
      <Radio value="b">Short</Radio>
      <Radio value="c">Another one</Radio>
    </Choices>
    <Chip onRemove={() => {}} removeLabel="Remove">
      {LONG}
    </Chip>
    <Field label={LONG}>
      <Slider format={() => LONG} />
    </Field>
    <Field label="Labels">
      <Tags defaultValue={[LONG, 'b']} />
    </Field>
    <Stepper aria-label="Many" defaultValue={123456789} />
    <Rating aria-label="Ten" max={10} />
    <Text>End</Text>
  </Stack>
);

mount({
  gallery: Gallery,
  texts: Texts,
  toggles: Toggles,
  chips: Chips,
  numbers: Numbers,
  lists: Lists,
  long: Long,
  scrolling: Scrolling,
  corner: Corner,
});
