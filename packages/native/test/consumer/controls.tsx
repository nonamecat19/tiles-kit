import { createRef } from 'react';
import {
  Bars,
  Button,
  Checkbox,
  Chip,
  Choices,
  ColorField,
  ColorPicker,
  Divider,
  Field,
  FileInput,
  FitText,
  Grid,
  Image,
  Input,
  Kbd,
  Popover,
  Radio,
  Range,
  Select,
  Slider,
  Stepper,
  Tooltip,
} from '@tiles-kit/native/components';
import type { FloatApi, PickedFile, RangeValue, SelectOption } from '@tiles-kit/native/components';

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

export const basics = (
  <Grid min={120} gap="s">
    <Image src="https://example.com/a.png" alt="" fit="contain" />
    <FitText num>{12} left</FitText>
    <ColorPicker swatches={[{ value: '#FFFFFF', label: 'White' }]} onValueChange={(value: string) => value} />
    <ColorField required labels={{ done: 'OK' }} />
  </Grid>
);
// @ts-expect-error
export const nameless = <Image src={null} />;
// @ts-expect-error
export const swatch = <ColorPicker swatches={[{ value: '#FFFFFF' }]} />;

interface Photo extends PickedFile {
  width: number;
}
const api = createRef<FloatApi>();
export const parts = (
  <>
    <Bars data={[{ label: 'Jan', value: 1, id: 7 }]} onSelect={(item) => item.id.toFixed()} highlight="max" />
    <FileInput<Photo> multiple pick={async () => null} onValueChange={(files) => files[0]?.width} />
    <Popover api={api} title="Filter" side="start" trigger={<Button kind="done">Filter</Button>}>
      <Kbd>Esc</Kbd>
    </Popover>
    <Tooltip text="Save the note" label>
      <Button icon>S</Button>
    </Tooltip>
    <Select multiple options={options} value={['apple']} onValueChange={(values: Fruit[]) => values.length} />
    <Divider label="or" />
    <Select options={[...options, 'separator', { value: 'plum', label: 'Plum' }]} value="apple" />
  </>
);
// @ts-expect-error
export const unpicked = <FileInput />;
// @ts-expect-error
export const many = <Select options={options} value={['apple']} />;
