import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Paint, flat } from '../surface/paint';
import type { Scale } from '../text/type';
import { useTheme } from '../theme/theme';
import { onWeb } from '../web';
import { HEIGHTS } from './button';
import { useControl } from './field';
import type { ControlProps } from './field';
import { Glyph } from './glyph';
import { Pressable } from './pressable';
import { useMember, useRoving } from './roving';
import type { Roving } from './roving';
import { useValue } from './value';

export interface RatingProps extends Omit<ViewProps, keyof ControlProps | 'children' | 'ref'>, ControlProps {
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number) => void) | undefined;
  max?: number | undefined;
  empty?: string | undefined;
  words?: ((value: number, max: number) => string) | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  scale?: Scale | undefined;
}

const STARS: Readonly<Record<Scale, number>> = { s: 22, m: 28, l: 36 };
const SIGNS: Readonly<Record<Scale, number>> = { s: 0.88, m: 1, l: 1.4 };
const SHAPE = 'M50 3 62.3 36 97.6 37.5 70 59.5 79.4 93.5 50 74 20.6 93.5 30 59.5 2.4 37.5 37.7 36Z';
const HOLE = 'M50 24.4 57.1 43.3 77.2 44.2 61.4 56.7 66.8 76.1 50 65 33.2 76.1 38.6 56.7 22.8 44.2 42.9 43.3Z';
const describe = (value: number, max: number) => `${value} of ${max}`;

function Star({ side, part }: { side: number; part: number }) {
  const { ink, forcedColors } = useTheme();
  const color = forcedColors ? 'CanvasText' : ink;
  const svg = (d: string) => (
    <Svg width={side} height={side} viewBox="0 0 100 100" aria-hidden>
      <Path d={d} fill={color} fillRule="evenodd" />
    </Svg>
  );
  return (
    <View style={{ width: side, height: side, alignItems: 'flex-start', pointerEvents: 'none' }}>
      {svg(`${SHAPE}${HOLE}`)}
      {part > 0 && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: side, alignItems: 'flex-start' }}>
          <View style={{ width: side * Math.min(1, part), height: side, overflow: 'hidden' }}>
            <View style={{ width: side, height: side, flexShrink: 0 }}>{svg(SHAPE)}</View>
          </View>
        </View>
      )}
    </View>
  );
}

interface StepProps {
  step: number;
  now: number;
  name: string;
  scale: Scale;
  disabled: boolean;
  roving: Roving;
  choose: () => void;
}

function Step({ step, now, name, scale, disabled, roving, choose }: StepProps) {
  const { ink, skin } = useTheme();
  const checked = step === now;
  const { node, props } = useMember(roving, { checked, disabled, choose });
  const side = HEIGHTS[scale];
  const radius = Math.min(12, skin.button.r ?? 12);
  return (
    <Pressable
      {...props}
      ref={node}
      role="radio"
      aria-checked={checked}
      aria-label={name}
      disabled={disabled}
      radius={radius}
      ring={-3}
      sink={0}
      onPress={() => !checked && choose()}
      style={{ width: side, height: side, alignItems: 'center', justifyContent: 'center' }}
    >
      {step ? (
        <Star side={STARS[scale]} part={step <= now ? 1 : 0} />
      ) : (
        <>
          {checked && <Paint rim={flat(ink)} ring={2} radius={radius} />}
          <Glyph name="clear" size={STARS[scale] * 0.9} />
        </>
      )}
    </Pressable>
  );
}

export function Rating({
  value,
  defaultValue = 0,
  onValueChange,
  max = 5,
  empty,
  words = describe,
  readOnly = false,
  required,
  disabled = false,
  scale = 'm',
  style,
  ...rest
}: RatingProps): ReactElement {
  const { size, ink, skin } = useTheme();
  const [now, change] = useValue(value, defaultValue, onValueChange);
  const roving = useRoving();
  const control = useControl({ ...rest, required }, () => roving.focus());
  const nameOf = (step: number) => {
    const name = step ? words(step, max) : (empty ?? '');
    return !onWeb && control.label ? `${control.label}, ${name}` : name;
  };
  const steps = Array.from({ length: max }, (_, i) => i + 1);

  if (readOnly) {
    const side = size * 1.3 * SIGNS[scale];
    const name = words(now, max);
    const spoken = { ...control.spoken } as Record<string, unknown>;
    delete spoken['aria-labelledby'];
    return (
      <View
        {...rest}
        {...spoken}
        role="img"
        accessible
        aria-label={control.label ? `${control.label}: ${name}` : name}
        style={[{ flexDirection: 'row', alignSelf: 'flex-start', gap: side * 0.12 }, style]}
      >
        {steps.map((step) => (
          <Star key={step} side={side} part={now - step + 1} />
        ))}
      </View>
    );
  }

  return (
    <View
      {...rest}
      {...control.spoken}
      role="radiogroup"
      style={[{ flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'flex-start', maxWidth: '100%' }, style]}
    >
      {control.invalid && <Paint rim={flat(ink)} ring={3} radius={Math.min(12, skin.button.r ?? 12)} />}
      {(empty === undefined ? steps : [0, ...steps]).map((step) => (
        <Step key={step} {...{ step, now, scale, disabled, roving }} name={nameOf(step)} choose={() => change(step)} />
      ))}
    </View>
  );
}
