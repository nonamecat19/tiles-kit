import {
  Checkbox,
  Chip,
  Choices,
  Field,
  Input,
  Radio,
  Range,
  Select,
  Slider,
  Stepper,
} from '@tile-kit/native/components';
import type { RangeValue, SelectOption } from '@tile-kit/native/components';

type Fruit = 'apple' | 'plum';
const options: readonly SelectOption<Fruit>[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'plum', label: 'Plum', note: 'Sour' },
];
const price: RangeValue = [1, 5];

export const form = (
  <>
    <Field label="Name" error={null}>
      <Input required onChangeText={(text) => text.trim()} style={{ width: 200 }} />
    </Field>
    <Select options={options} value={null} onValueChange={(value: Fruit) => value} />
    <Choices legend="Plan" look="segments" onValueChange={(value) => value.length}>
      <Radio value="a">A</Radio>
    </Choices>
    <Checkbox onValueChange={(on: boolean) => on}>Yes</Checkbox>
    <Slider onValueChange={(value) => value.toFixed(1)} />
    <Range value={price} onValueChange={([low, high]) => high - low} />
    <Stepper value={null} onValueChange={(value: number | null) => value} />
    <Chip pressed onPress={() => {}}>
      Vegan
    </Chip>
  </>
);

// @ts-expect-error
export const unnamed = <Chip onRemove={() => {}}>Milk</Chip>;
// @ts-expect-error
export const hint = <Checkbox hint="Alone" />;
