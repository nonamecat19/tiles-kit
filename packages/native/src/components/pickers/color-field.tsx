import { useState } from 'react';
import type { ReactElement } from 'react';
import { useValue } from '../controls/value';
import type { Insets } from '../overlays/overlay';
import { readHex } from './colors';
import type { ColorPickerProps } from './color-picker';
import { Palette, Patch, colorName } from './palette';
import { Popup } from './popup';
import { Trigger } from './trigger';
import type { TriggerLook } from './trigger';
import { wordsOf } from './words';

type Shared = 'value' | 'defaultValue' | 'onValueChange' | 'swatches' | 'custom' | 'labels';

export interface ColorFieldProps extends TriggerLook, Pick<ColorPickerProps, Shared> {
  insets?: Insets | undefined;
}

export function ColorField(props: ColorFieldProps): ReactElement {
  const { value, defaultValue = '', onValueChange, swatches = [], custom = true, labels, insets, ...look } = props;
  const [held, change] = useValue(value, defaultValue, onValueChange);
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const words = wordsOf(labels);
  const now = readHex(held) ?? '';
  const finish = (next: string) => {
    setOpen(false);
    if (next !== now) change(next);
  };
  return (
    <>
      <Trigger
        {...look}
        text={colorName(now, swatches)}
        hint={words.chooseColor}
        clear={words.clear}
        icon={<Patch value={now} size={24} radius={6} />}
        open={open}
        onOpen={() => {
          setDraft(now);
          setOpen(true);
        }}
        onClear={() => finish('')}
      />
      <Popup
        open={open}
        title={words.chooseColor}
        words={words}
        insets={insets}
        onClose={() => setOpen(false)}
        onDone={() => finish(draft)}
      >
        <Palette value={draft} onPick={setDraft} clearable={false} disabled={false} {...{ swatches, custom, words }} />
      </Popup>
    </>
  );
}
