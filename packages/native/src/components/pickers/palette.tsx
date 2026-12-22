import { useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement, Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextInputInstance, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { controlRadius } from '../controls/button';
import { Field } from '../controls/field';
import { Pressable, TARGET } from '../controls/pressable';
import { useMember, useRoving } from '../controls/roving';
import type { Roving } from '../controls/roving';
import { Slider } from '../controls/slider';
import { TextBox } from '../controls/textbox';
import { cornerStyle } from '../surface/paint';
import { Icon } from '../text/icon';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';
import { HUES, follow, inkOn, readHex, toHex } from './colors';
import type { Hsv } from './colors';
import type { PickerLabels } from './words';

export interface ColorSwatch {
  value: string;
  label: string;
}

const EDGE = 5;
const FIRST: Hsv = { h: 0, s: 100, v: 100 };
const TRUE_COLOR = webOnly({ forcedColorAdjust: 'none' });

export const colorName = (value: string, swatches: readonly ColorSwatch[]): string =>
  swatches.find((swatch) => readHex(swatch.value) === value)?.label ?? value;

export function Patch({ value, size, radius }: { value: string; size: number; radius: number }): ReactElement {
  const { ink, wall, forcedColors } = useTheme();
  const line = forcedColors ? 'CanvasText' : ink;
  const look: ViewStyle = {
    width: size,
    height: size,
    flexShrink: 0,
    borderWidth: 1.5,
    borderStyle: 'solid',
    borderColor: forcedColors ? line : fade(ink, 0.62),
  };
  return (
    <View aria-hidden style={[look, cornerStyle(radius, wall.corner), { overflow: 'hidden' }]}>
      {value !== '' && <View style={[StyleSheet.absoluteFill, { backgroundColor: value }, TRUE_COLOR]} />}
      {value === '' && (
        <Svg width="100%" height="100%" viewBox="0 0 24 24">
          <Path d="M3 21 21 3" stroke={line} strokeWidth={2} />
        </Svg>
      )}
    </View>
  );
}

interface SwatchProps {
  value: string;
  name: string;
  checked: boolean;
  disabled: boolean;
  roving: Roving;
  onPick: () => void;
}

function Swatch({ value, name, checked, disabled, roving, onPick }: SwatchProps) {
  const { ink, skin, inner, wall, forcedColors } = useTheme();
  const choose = () => {
    if (!checked) onPick();
  };
  const { node, props } = useMember(roving, { checked, disabled, choose });
  const side = TARGET - 2 * EDGE;
  const radius = Math.min(side / 2, controlRadius(skin, inner));
  const around = radius === 0 ? 0 : radius + EDGE;
  return (
    <Pressable
      {...props}
      ref={node}
      role="radio"
      aria-checked={checked}
      aria-label={name}
      disabled={disabled}
      onPress={choose}
      radius={around}
      ring={2}
      sink={0}
      style={{ width: TARGET, height: TARGET, alignItems: 'center', justifyContent: 'center' }}
    >
      {checked && (
        <View
          style={[
            StyleSheet.absoluteFill,
            cornerStyle(around, wall.corner),
            { borderWidth: 2.5, borderStyle: 'solid', borderColor: forcedColors ? 'Highlight' : ink },
          ]}
        />
      )}
      <Patch value={value} size={side} radius={radius} />
      {checked && value !== '' && (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, TRUE_COLOR]}>
          <Icon size={20} color={inkOn(value)}>
            <Svg viewBox="0 0 24 24" strokeWidth={3}>
              <Path d="M5 12.5l4.5 4.5L19 7" />
            </Svg>
          </Icon>
        </View>
      )}
    </Pressable>
  );
}

export interface PaletteProps {
  ref?: Ref<{ focus: () => void }> | undefined;
  value: string;
  onPick: (value: string) => void;
  swatches: readonly ColorSwatch[];
  custom: boolean;
  clearable: boolean;
  disabled: boolean;
  invalid?: boolean | undefined;
  required?: boolean | undefined;
  label?: string | undefined;
  words: PickerLabels;
}

export function Palette(props: PaletteProps): ReactElement {
  const { ref, value, onPick, swatches, custom, clearable, disabled, invalid, required, label, words } = props;
  const { size, skin, inner } = useTheme();
  const roving = useRoving();
  const line = useRef<TextInputInstance>(null);
  const [kept, setKept] = useState<Hsv>(FIRST);
  const [draft, setDraft] = useState<{ text: string; value: string; left: boolean } | null>(null);
  const hsv = follow(value, kept);
  const { h, s, v } = hsv;
  const choices = [
    ...(clearable ? [{ value: '', label: words.noColor }] : []),
    ...swatches.map((swatch) => ({ value: readHex(swatch.value) ?? '', label: swatch.label })),
  ].filter((choice, i) => choice.value !== '' || (clearable && i === 0));
  useImperativeHandle(ref, () => ({ focus: () => (choices.length ? roving.focus() : line.current?.focus()) }));

  const put = (next: string) => {
    if (next !== value) onPick(next);
  };
  const turn = (part: Partial<Hsv>) => {
    const next = { ...hsv, ...part };
    setKept(next);
    setDraft(null);
    put(toHex(next));
  };
  const written = draft?.value === value ? draft : null;
  const write = (text: string) => {
    const next = readHex(text);
    setDraft({ text, value: next ?? value, left: false });
    if (next !== null) put(next);
  };
  const leave = () =>
    setDraft(
      written && written.text.trim() !== '' && readHex(written.text) === null ? { ...written, left: true } : null,
    );
  const named = (part: string) => (!onWeb && label ? `${label}, ${part}` : part);
  const own = (part: string) => (onWeb ? {} : { 'aria-label': named(part) });
  const percent = (part: number) => `${part}%`;
  return (
    <View style={{ gap: size, alignSelf: 'stretch', minWidth: 0 }}>
      {choices.length > 0 && (
        <View
          role="radiogroup"
          aria-label={words.colors}
          {...webOnly({
            'aria-invalid': invalid || undefined,
            'aria-required': required || undefined,
            'aria-disabled': disabled || undefined,
          })}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
        >
          {choices.map((choice) => (
            <Swatch
              key={choice.value}
              value={choice.value}
              name={named(choice.label)}
              checked={choice.value === value}
              {...{ disabled, roving }}
              onPick={() => {
                setDraft(null);
                put(choice.value);
              }}
            />
          ))}
        </View>
      )}
      {custom && (
        <>
          <Field label={words.hex} error={written?.left ? words.wrongHex : null}>
            <TextBox
              {...own(words.hex)}
              ref={line}
              value={written?.text ?? value}
              onChangeText={write}
              onBlur={leave}
              onSubmitEditing={leave}
              disabled={disabled}
              placeholder="#RRGGBB"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect={false}
              spellCheck={false}
              lead={<Patch value={value} size={26} radius={Math.min(8, controlRadius(skin, inner))} />}
              lineStyle={{ writingDirection: 'ltr' }}
            />
          </Field>
          <Field label={words.hue}>
            <Slider
              {...own(words.hue)}
              value={Math.round(h) % 360}
              max={359}
              onValueChange={(next) => turn({ h: next })}
              format={(next) => `${next}°`}
              ramp={HUES}
              disabled={disabled}
            />
          </Field>
          <Field label={words.saturation}>
            <Slider
              {...own(words.saturation)}
              value={Math.round(s)}
              onValueChange={(next) => turn({ s: next })}
              format={percent}
              ramp={[toHex({ h, s: 0, v }), toHex({ h, s: 100, v })]}
              disabled={disabled}
            />
          </Field>
          <Field label={words.brightness}>
            <Slider
              {...own(words.brightness)}
              value={Math.round(v)}
              onValueChange={(next) => turn({ v: next })}
              format={percent}
              ramp={['#000000', toHex({ h, s, v: 100 })]}
              disabled={disabled}
            />
          </Field>
        </>
      )}
    </View>
  );
}
