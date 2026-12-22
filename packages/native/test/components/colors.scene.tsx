import { useState } from 'react';
import { Card, ColorField, ColorPicker, Field } from '../../src/components/index';
import type { ColorPickerProps } from '../../src/components/index';
import { log, mount } from './mount';

const swatches = [
  { value: '#FFFFFF', label: 'White' },
  { value: '#ffd54a', label: 'Yellow' },
  { value: '#1E90FF', label: 'Blue' },
  { value: '#111111', label: 'Black' },
];

const Held = ({ start = '#1E90FF', ...props }: { start?: string } & ColorPickerProps) => {
  const [value, setValue] = useState(start);
  return (
    <ColorPicker
      {...props}
      value={value}
      onValueChange={(next) => {
        log(next || 'empty');
        setValue(next);
      }}
    />
  );
};

mount({
  picker: () => (
    <Field label="Light" hint="Color of the lamp">
      <Held swatches={swatches} clearable testID="picker" />
    </Field>
  ),
  custom: () => <Held aria-label="Light" start="#FF0000" />,
  gray: () => <Held aria-label="Light" start="#808080" />,
  list: () => (
    <Field label="Label" error="Choose a color">
      <ColorPicker swatches={swatches} custom={false} defaultValue="#ffd54a" onValueChange={log} required />
    </Field>
  ),
  frozen: () => <ColorPicker aria-label="Light" swatches={swatches} value="#1E90FF" onValueChange={log} />,
  off: () => <ColorPicker aria-label="Light" swatches={swatches} defaultValue="#1E90FF" disabled />,
  field: () => (
    <>
      <Field label="Light">
        <ColorField swatches={swatches} defaultValue="#1e90ff" onValueChange={(next) => log(next || 'empty')} />
      </Field>
      <Card tone="b">
        <Field label="Label" error="Choose a color">
          <ColorField swatches={swatches} custom={false} required />
        </Field>
      </Card>
    </>
  ),
  words: () => (
    <ColorField
      aria-label="Колір"
      labels={{
        chooseColor: 'Оберіть колір',
        hue: 'Відтінок',
        saturation: 'Насиченість',
        brightness: 'Яскравість',
        hex: 'Код',
        cancel: 'Скасувати',
        done: 'Готово',
      }}
    />
  ),
});
