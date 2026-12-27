import { useId, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement, Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import type { HostInstance, StyleProp, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { InRow } from '../layout/axis';
import { Paint, cornerStyle, flat } from '../surface/paint';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';
import { HEIGHTS, controlRadius } from './button';
import { useControl } from './field';
import type { ControlProps } from './field';
import { Pressable } from './pressable';
import { frameOf } from './textbox';
import { useLatest, useValue } from './value';

export interface PickedFile {
  name: string;
  uri?: string | undefined;
  type?: string | undefined;
  size?: number | undefined;
}

export interface FileInputWords {
  choose: string;
  chooseMany: string;
  none: string;
  many(count: number): string;
}

type Picked<F> = readonly F[] | null | undefined;

export interface FileInputProps<F extends PickedFile = PickedFile> extends ControlProps {
  pick: (wanted: { multiple: boolean }) => Picked<F> | Promise<Picked<F>>;
  onPickError?: ((error: unknown) => void) | undefined;
  value?: readonly F[] | undefined;
  defaultValue?: readonly F[] | undefined;
  onValueChange?: ((files: F[]) => void) | undefined;
  multiple?: boolean | undefined;
  look?: 'drop' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  format?: ((file: F) => string) | undefined;
  words?: Partial<FileInputWords> | undefined;
  disabled?: boolean | undefined;
  style?: StyleProp<ViewStyle>;
  testID?: string | undefined;
  ref?: Ref<HostInstance> | undefined;
}

const WORDS: FileInputWords = {
  choose: 'Choose file',
  chooseMany: 'Choose files',
  none: 'No file chosen',
  many: (count) => `${count} files`,
};
const NONE: readonly never[] = [];

export function FileInput<F extends PickedFile = PickedFile>({
  pick,
  onPickError,
  value,
  defaultValue = NONE,
  onValueChange,
  multiple = false,
  look,
  tone,
  scale = 'm',
  format,
  words,
  disabled = false,
  required,
  style,
  testID,
  ref,
  ...own
}: FileInputProps<F>): ReactElement {
  const id = useId();
  const host = useRef<HostInstance | null>(null);
  useImperativeHandle(ref, () => host.current!, []);
  const theme = useTheme(tone);
  const [files, change] = useValue<readonly F[]>(value, defaultValue, (next) => onValueChange?.([...next]));
  const latest = useLatest(change);
  const [busy, setBusy] = useState(false);
  const [hovered, setHovered] = useState(false);
  const isBusy = useRef(false);
  const control = useControl({ ...own, required }, () => host.current?.focus());
  const word = { ...WORDS, ...words };

  const choose = async () => {
    if (isBusy.current || disabled) return;
    isBusy.current = true;
    setBusy(true);
    try {
      const found = await pick({ multiple });
      if (found) latest.current(multiple ? found : found.slice(0, 1));
    } catch (error) {
      if (!onPickError) throw error;
      onPickError(error);
    } finally {
      isBusy.current = false;
      setBusy(false);
    }
  };

  const { skin, size: base } = theme;
  const size = base * SCALES[scale];
  const height = HEIGHTS[scale];
  const radius = controlRadius(skin, theme.inner);
  const { ink, paint } = frameOf(theme, { toned: tone !== undefined, invalid: control.invalid, hovered });
  const isDrop = look === 'drop';
  const line = control.invalid ? 3 : 1.5;
  const text = files.length === 0 ? word.none : files.length === 1 ? files[0]!.name : word.many(files.length);
  const listed = files.length > 1 || (files.length === 1 && format !== undefined);
  const names = files.map((file) => (format ? format(file) : file.name));
  const action = multiple ? word.chooseMany : word.choose;
  const described = control.spoken as { 'aria-describedby'?: string; accessibilityHint?: string };
  const spoken = onWeb
    ? {
        ...control.spoken,
        'aria-invalid': undefined,
        'aria-required': undefined,
        'aria-label': control.label === undefined ? action : own['aria-label'],
        'aria-describedby': [`${id}-text`, listed && `${id}-files`, described['aria-describedby']]
          .filter(Boolean)
          .join(' '),
      }
    : {
        ...control.spoken,
        'aria-label': control.label ?? action,
        accessibilityValue: { text: listed ? names.join(', ') : text },
      };
  const side = height - 8;
  return (
    <View style={style}>
      <Pressable
        {...spoken}
        ref={host}
        testID={testID}
        disabled={disabled}
        busy={busy}
        onPress={() => void choose()}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        radius={radius}
        ink={ink}
        sink={0}
        layer={false}
        ring={2}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          alignContent: 'center',
          columnGap: size * 0.8,
          rowGap: 4,
          minWidth: 0,
          minHeight: isDrop ? height * 2.6 : height,
          paddingVertical: isDrop ? height * 0.8 : 4,
          paddingHorizontal: isDrop ? 16 : 4,
        }}
      >
        <Paint {...paint} {...(isDrop ? { rim: null, ring: 0 } : {})} radius={radius} ink={ink} />
        {isDrop && (
          <View
            style={[
              StyleSheet.absoluteFill,
              cornerStyle(radius, theme.wall.corner),
              {
                borderWidth: line,
                borderStyle: 'dashed',
                borderColor: control.invalid || hovered ? ink : fade(ink, 0.62),
                pointerEvents: 'none',
              },
            ]}
          />
        )}
        <Scope tone={tone} ink={ink} size={size}>
          <InRow value>
            <View
              {...webOnly({ 'aria-hidden': true })}
              style={{
                justifyContent: 'center',
                flexShrink: 1,
                minHeight: side,
                paddingHorizontal: side * 0.42,
                paddingVertical: size * 0.2,
              }}
            >
              <Paint rim={flat(fade(ink, 0.62))} ring={1} radius={Math.max(0, radius - 4)} ink={ink} />
              <Text style={{ lineHeight: size * 1.25 }}>{action}</Text>
            </View>
            <Text
              id={`${id}-text`}
              style={{
                flexGrow: 1,
                flexBasis: size * 6,
                lineHeight: size * 1.25,
                marginEnd: 8,
                opacity: busy ? 0.6 : 1,
              }}
            >
              {text}
            </Text>
          </InRow>
        </Scope>
      </Pressable>
      {listed && (
        <View id={`${id}-files`} role="list" style={{ gap: base * 0.2, marginTop: base * 0.4 }}>
          {names.map((name, i) => (
            <View key={i} role="listitem">
              <Text style={{ fontSize: base * 0.9, lineHeight: base * 0.9 * 1.35 }}>{name}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
