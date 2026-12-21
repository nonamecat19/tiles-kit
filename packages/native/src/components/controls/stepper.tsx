import { useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import type { TextInputKeyPressEvent } from 'react-native';
import { SCALES } from '../text/type';
import { useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';
import { Button, HEIGHTS } from './button';
import { Glyph } from './glyph';
import { TextBox } from './textbox';
import type { FieldInputProps } from './textbox';
import { snap, stepBy, useValue } from './value';

export interface StepperProps extends FieldInputProps {
  value?: number | null | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number | null) => void) | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | 'any' | undefined;
  words?: { less?: string | undefined; more?: string | undefined } | undefined;
}

const clean = (text: string) => text.replace(',', '.').replace(/[^\d.-]/g, '');
const numberOf = (text: string) => (/\d/.test(text) ? Number(text) : NaN);

export function Stepper({
  value,
  defaultValue,
  onValueChange,
  onChangeText,
  onKeyPress,
  onBlur,
  min = -Infinity,
  max = Infinity,
  step = 1,
  words,
  style,
  ...rest
}: StepperProps): ReactElement {
  const limits = { min, max, step };
  const [now, change] = useValue<number | null>(value, defaultValue ?? null, onValueChange);
  const [draft, setDraft] = useState<string | null>(null);
  const { size } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { scale = 'm', disabled, readOnly } = rest;
  const side = Math.min(HEIGHTS.m, HEIGHTS[scale] - 8);
  const text = draft ?? (now === null ? '' : String(now));
  const next = (by: 1 | -1) => stepBy(now ?? 0, by, limits);
  const free = (by: 1 | -1) => !disabled && !readOnly && (now === null || (next(by) - now) * by > 0);
  const move = (by: 1 | -1) => {
    if (!free(by)) return;
    setDraft(null);
    change(next(by));
  };
  const type = (typed: string) => {
    onChangeText?.(typed);
    const kept = clean(typed);
    setDraft(kept);
    if (kept === '') {
      if (now !== null) change(null);
      return;
    }
    const read = numberOf(kept);
    if (Number.isFinite(read) && read !== now && read >= min && read <= max) change(read);
  };
  const settle = () => {
    if (draft === null) return;
    const read = numberOf(draft);
    setDraft(null);
    if (!Number.isFinite(read)) return;
    const kept = snap(read, limits);
    if (kept !== now) change(kept);
  };
  const press = (event: TextInputKeyPressEvent) => {
    onKeyPress?.(event);
    const by = { ArrowUp: 1, ArrowDown: -1 }[event.nativeEvent.key] as 1 | -1 | undefined;
    if (!by) return;
    event.preventDefault();
    move(by);
  };
  const button = (by: 1 | -1, word: string, name: string | undefined) => (
    <Button
      look="plain"
      icon
      disabled={!free(by)}
      aria-label={name ? `${word}, ${name}` : word}
      {...webOnly({ tabIndex: -1 })}
      onPress={() => move(by)}
      style={{ width: side, height: side }}
    >
      <Glyph name={by > 0 ? 'more' : 'less'} />
    </Button>
  );
  const whole = step !== 'any' && Number.isInteger(step) && (!Number.isFinite(min) || Number.isInteger(min));
  const signed = !onWeb && min < 0;
  const keyboard = signed
    ? { keyboardType: Platform.OS === 'ios' ? ('numbers-and-punctuation' as const) : ('numeric' as const) }
    : { inputMode: whole ? ('numeric' as const) : ('decimal' as const) };
  return (
    <TextBox
      {...keyboard}
      {...rest}
      spokenMore={() =>
        webOnly({
          role: 'spinbutton',
          'aria-valuenow': now ?? undefined,
          'aria-valuemin': Number.isFinite(min) ? min : undefined,
          'aria-valuemax': Number.isFinite(max) ? max : undefined,
        })
      }
      value={text}
      onChangeText={type}
      onKeyPress={press}
      onBlur={(event) => {
        settle();
        onBlur?.(event);
      }}
      tight={[true, true]}
      lead={({ label }) => button(-1, words?.less ?? 'Decrease', label)}
      trail={({ label }) => button(1, words?.more ?? 'Increase', label)}
      style={[{ alignSelf: 'flex-start', gap: 0, maxWidth: '100%' }, style]}
      lineStyle={{
        flexBasis: Math.max(3, text.length + 1) * Math.max(16, size * SCALES[scale]) * 0.68 * Math.max(1, fontScale),
        flexGrow: 0,
        textAlign: 'center',
        fontVariant: ['tabular-nums'],
      }}
    />
  );
}
