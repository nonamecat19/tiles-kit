import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { TextInputInstance, TextInputKeyPressEvent } from 'react-native';
import { useSay } from '../text/say';
import { Text } from '../text/text';
import { Words } from '../text/words';
import { useTheme } from '../theme/theme';
import { webOnly } from '../web';
import { Button, HEIGHTS } from './button';
import { Glyph } from './glyph';
import { TextBox } from './textbox';
import type { FieldInputProps } from './textbox';
import { useValue } from './value';

interface TextValue {
  value?: string | undefined;
  defaultValue?: string | undefined;
}

export interface InputProps extends FieldInputProps, TextValue {
  before?: ReactNode;
  after?: ReactNode;
  reveal?: ReactNode;
}

export function Input({
  value,
  defaultValue = '',
  onChangeText,
  before,
  after,
  reveal,
  secureTextEntry,
  ...rest
}: InputProps): ReactElement {
  const [now, change] = useValue(value, defaultValue, onChangeText);
  const [shown, setShown] = useState(false);
  const { scale = 'm', disabled } = rest;
  const side = Math.min(36, HEIGHTS[scale] - 8);
  return (
    <TextBox
      {...rest}
      value={now}
      onChangeText={change}
      secureTextEntry={reveal == null ? secureTextEntry : !shown}
      lead={before != null && <Words>{before}</Words>}
      tight={[false, reveal != null]}
      trail={
        <>
          {after != null && <Words>{after}</Words>}
          {reveal != null && (
            <Button
              look="plain"
              scale="s"
              pressed={shown}
              disabled={disabled}
              onPress={() => setShown(!shown)}
              style={{ minHeight: side, flexShrink: 0 }}
            >
              {reveal}
            </Button>
          )}
        </>
      }
    />
  );
}

export interface TextareaProps extends FieldInputProps, TextValue {
  rows?: number | undefined;
  max?: number | undefined;
  count?: boolean | ((used: number, max: number | null) => string) | undefined;
}

const PAUSE = 1000;
const MOST_ROWS = 12;
const plural = (n: number) => `${n} ${n === 1 ? 'character' : 'characters'}`;
const describe = (used: number, max: number | null) => {
  if (max === null) return plural(used);
  return used > max ? `${plural(used - max)} too many` : `${plural(max - used)} left`;
};

export function Textarea({
  value,
  defaultValue = '',
  onChangeText,
  rows = 3,
  max,
  count = false,
  ...rest
}: TextareaProps): ReactElement {
  const [now, change] = useValue(value, defaultValue, onChangeText);
  const [say, region] = useSay();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { size } = useTheme();
  useEffect(() => () => clearTimeout(timer.current), []);
  const most = max ?? rest.maxLength ?? null;
  const over = most !== null && now.length > most;
  const text = typeof count === 'function' ? count : describe;
  return (
    <View>
      <TextBox
        {...rest}
        aria-invalid={rest['aria-invalid'] ?? (over || undefined)}
        value={now}
        rows={rows}
        most={MOST_ROWS}
        onChangeText={(next) => {
          change(next);
          if (!count) return;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => say(text(next.length, most)), PAUSE);
        }}
      />
      {count && (
        <Text
          scale="s"
          muted={!over}
          weight={over ? 700 : undefined}
          style={[
            { marginTop: size * 0.4, fontVariant: ['tabular-nums'] },
            over && { textDecorationLine: 'underline' },
          ]}
        >
          {text(now.length, most)}
        </Text>
      )}
      {count && region}
    </View>
  );
}

export interface SearchProps extends FieldInputProps, TextValue {
  onClear?: (() => void) | undefined;
  clearLabel?: string | undefined;
  icon?: ReactNode;
}

interface KeyUp {
  key: string;
  stopPropagation(): void;
}

export function Search({
  ref,
  value,
  defaultValue = '',
  onChangeText,
  onKeyPress,
  onClear,
  clearLabel = 'Clear',
  icon = <Glyph name="search" />,
  ...rest
}: SearchProps): ReactElement {
  const node = useRef<TextInputInstance | null>(null);
  const cleared = useRef(false);
  useImperativeHandle(ref, () => node.current!, []);
  const [now, change] = useValue(value, defaultValue, onChangeText);
  const { scale = 'm', disabled, readOnly } = rest;
  const side = Math.min(36, HEIGHTS[scale] - 8);
  const open = now !== '' && !disabled && !readOnly;
  const clear = () => {
    change('');
    onClear?.();
  };
  const press = (event: TextInputKeyPressEvent) => {
    onKeyPress?.(event);
    if (event.nativeEvent.key !== 'Escape' || !open) return;
    event.preventDefault();
    cleared.current = true;
    clear();
  };
  const release = (event: KeyUp) => {
    if (event.key !== 'Escape' || !cleared.current) return;
    cleared.current = false;
    event.stopPropagation();
  };
  return (
    <TextBox
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
      {...rest}
      {...webOnly({ onKeyUp: release })}
      ref={node}
      spokenMore={() => webOnly({ role: 'searchbox' })}
      value={now}
      onChangeText={change}
      onKeyPress={press}
      lead={icon}
      tight={[false, open]}
      trail={
        open && (
          <Button
            look="plain"
            scale="s"
            icon
            aria-label={clearLabel}
            onPress={() => {
              node.current?.focus();
              clear();
            }}
            style={{ width: side, height: side }}
          >
            <Glyph name="clear" />
          </Button>
        )
      }
    />
  );
}
