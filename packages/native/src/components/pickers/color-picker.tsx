import { useRef } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useControl } from '../controls/field';
import type { ControlProps } from '../controls/field';
import { useValue } from '../controls/value';
import { readHex } from './colors';
import { Palette, colorName } from './palette';
import type { ColorSwatch } from './palette';
import { wordsOf } from './words';
import type { PickerLabels } from './words';

export interface ColorPickerProps extends ControlProps {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  swatches?: readonly ColorSwatch[] | undefined;
  custom?: boolean | undefined;
  clearable?: boolean | undefined;
  disabled?: boolean | undefined;
  labels?: Partial<PickerLabels> | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle>;
}

const NONE: readonly ColorSwatch[] = [];

export function ColorPicker(props: ColorPickerProps): ReactElement {
  const {
    value,
    defaultValue = '',
    onValueChange,
    swatches = NONE,
    custom = true,
    clearable = false,
    ...others
  } = props;
  const { disabled = false, labels, testID, style, ...own } = others;
  const [held, change] = useValue(value, defaultValue, onValueChange);
  const now = readHex(held) ?? '';
  const palette = useRef<{ focus: () => void }>(null);
  const control = useControl(own, () => palette.current?.focus(), colorName(now, swatches) || undefined);
  const { 'aria-invalid': _invalid, 'aria-required': _required, ...group } = control.spoken as Record<string, unknown>;
  return (
    <View {...group} role="group" testID={testID} style={[{ alignSelf: 'stretch', minWidth: 0 }, style]}>
      <Palette
        ref={palette}
        value={now}
        onPick={change}
        words={wordsOf(labels)}
        invalid={control.invalid}
        required={own.required}
        label={control.label}
        {...{ swatches, custom, clearable, disabled }}
      />
    </View>
  );
}
