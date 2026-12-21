import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { HostInstance, StyleProp, ViewStyle } from 'react-native';
import type { Tone } from '@tile-kit/themes';
import { InRow } from '../layout/axis';
import { HAIRLINE } from '../layout/divider';
import { Paint, flat } from '../surface/paint';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';
import { HEIGHTS, controlRadius } from './button';
import { useControl } from './field';
import type { ControlProps } from './field';
import { Glyph } from './glyph';
import { Pressable } from './pressable';
import { frameOf } from './textbox';
import { useValue } from './value';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  note?: string | undefined;
  icon?: ReactNode;
  disabled?: boolean | undefined;
}

export interface SelectProps<T extends string = string> extends ControlProps {
  options: readonly SelectOption<T>[];
  value?: T | null | undefined;
  defaultValue?: T | undefined;
  onValueChange?: ((value: T) => void) | undefined;
  placeholder?: string | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  disabled?: boolean | undefined;
  style?: StyleProp<ViewStyle>;
  testID?: string | undefined;
  ref?: Ref<HostInstance> | undefined;
}

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface KeyDown {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  preventDefault(): void;
}

const WIDE = 600;
const EDGE = 8;
const MOST = 420;
const PAD = 6;
const PAUSE = 700;
const SCRIM = 'rgba(0, 0, 0, 0.5)';
const LIFT = [{ dx: 0, dy: 10, blur: 28, spread: -8, inset: false, color: '#00000059' }];

function placeOf(spot: Spot, screen: { width: number; height: number }): ViewStyle {
  const below = screen.height - spot.y - spot.h - 2 * EDGE;
  const above = spot.y - 2 * EDGE;
  const up = below < Math.min(MOST, 240) && above > below;
  const width = Math.min(Math.max(spot.w, 200), screen.width - 2 * EDGE);
  return {
    position: 'absolute',
    left: Math.max(EDGE, Math.min(spot.x, screen.width - EDGE - width)),
    width,
    maxHeight: Math.min(MOST, Math.max(120, up ? above : below)),
    ...(up ? { bottom: screen.height - spot.y + EDGE } : { top: spot.y + spot.h + EDGE }),
  };
}

const SHEET: ViewStyle = {
  position: 'absolute',
  left: EDGE,
  right: EDGE,
  bottom: EDGE * 2,
  marginHorizontal: 'auto',
  maxWidth: MOST,
  width: 'auto',
};

export function Select<T extends string = string>({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = '',
  tone,
  scale = 'm',
  disabled = false,
  required,
  style,
  testID,
  ref,
  ...own
}: SelectProps<T>): ReactElement {
  const trigger = useRef<HostInstance | null>(null);
  const rows = useRef(new Map<T, HostInstance | null>());
  const typed = useRef<{ text: string; timer?: ReturnType<typeof setTimeout> }>({ text: '' });
  useImperativeHandle(ref, () => trigger.current!, []);
  const theme = useTheme(tone);
  const screen = useWindowDimensions();
  const [now, change] = useValue<T | null>(value, defaultValue ?? null, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  const [spot, setSpot] = useState<Spot | null>(null);
  const [open, setOpen] = useState(false);
  const control = useControl({ ...own, required }, () => trigger.current?.focus());
  const chosen = options.find((option) => option.value === now);
  const free = options.filter((option) => !option.disabled);

  const show = () => {
    if (disabled || open) return;
    trigger.current?.measureInWindow((x, y, w, h) => {
      setSpot({ x, y, w, h });
      setOpen(true);
    });
  };
  const hide = () => setOpen(false);
  const pick = (option: SelectOption<T>) => {
    hide();
    if (option.value !== now) change(option.value);
  };

  const target = (chosen && !chosen.disabled ? chosen : free[0])?.value;
  const focusRow = (to: T | undefined) => to !== undefined && rows.current.get(to)?.focus();
  useEffect(() => {
    if (!open || !onWeb) return;
    const timer = setTimeout(() => focusRow(target));
    return () => clearTimeout(timer);
  }, [open]);
  useEffect(() => () => clearTimeout(typed.current.timer), []);

  const seek = (key: string, from: number) => {
    const { current } = typed;
    clearTimeout(current.timer);
    current.text += key.toLocaleLowerCase();
    current.timer = setTimeout(() => (current.text = ''), PAUSE);
    const { text } = current;
    const same = [...text].every((one) => one === text[0]);
    const start = same ? from + 1 : from;
    const order = [...free.slice(start), ...free.slice(0, start)];
    return order.find(({ label }) => label.toLocaleLowerCase().startsWith(same ? text[0]! : text));
  };
  const onRowKey = (event: KeyDown, option: SelectOption<T>) => {
    const { key } = event;
    if (key === 'Tab') {
      event.preventDefault();
      hide();
      return;
    }
    const at = free.indexOf(option);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: free.length - 1 }[key];
    const letter = key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (to === undefined && !letter) return;
    event.preventDefault();
    const next = to === undefined ? seek(key, at) : free[Math.min(free.length - 1, Math.max(0, to))];
    focusRow(next?.value);
  };

  const { skin, size: base, wall, page } = theme;
  const radius = controlRadius(skin, theme.inner);
  const height = HEIGHTS[scale];
  const size = base * SCALES[scale];
  const font = Math.max(16, size);
  const { ink, paint } = frameOf(theme, { toned: tone !== undefined, invalid: control.invalid, focused: open });
  const panelInk = tone ? skin.ink : page.ink;
  const panelRadius = Math.min(wall.r, 22 + PAD);
  const words = chosen?.label ?? placeholder;
  const spoken = onWeb
    ? {
        ...control.spoken,
        ...webOnly({
          'aria-haspopup': 'listbox',
          onKeyDown: (event: KeyDown) => {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            show();
          },
        }),
      }
    : { ...control.spoken, accessibilityValue: { text: words } };

  return (
    <>
      <Pressable
        {...spoken}
        ref={trigger}
        role="combobox"
        aria-expanded={open}
        disabled={disabled}
        testID={testID}
        onPress={show}
        radius={radius}
        ink={ink}
        sink={0}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            alignSelf: 'stretch',
            minWidth: 0,
            minHeight: height,
            paddingHorizontal: Math.max(14, radius * 0.7),
            paddingVertical: size * 0.35,
          },
          webOnly({ tabIndex: disabled ? -1 : 0 }),
          style,
        ]}
      >
        <Paint {...paint} radius={radius} ink={ink} />
        <Scope tone={tone} ink={ink} size={font}>
          <InRow value>
            {chosen?.icon}
            <Text
              style={{
                flexGrow: 1,
                flexBasis: 0,
                lineHeight: font * 1.25,
                fontStyle: chosen ? 'normal' : 'italic',
              }}
            >
              {words}
            </Text>
            <Glyph name="down" size={font * 1.1} />
          </InRow>
        </Scope>
      </Pressable>
      <Modal
        transparent
        visible={open}
        onRequestClose={hide}
        animationType="none"
        statusBarTranslucent
        {...webOnly({ 'aria-label': control.label ?? 'Options' })}
      >
        <View onAccessibilityEscape={hide} style={StyleSheet.absoluteFill}>
          <View
            testID={testID && `${testID}-scrim`}
            onStartShouldSetResponder={() => true}
            onResponderRelease={hide}
            style={[StyleSheet.absoluteFill, screen.width < WIDE && { backgroundColor: SCRIM }]}
          />
          <View
            accessibilityViewIsModal
            testID={testID && `${testID}-options`}
            style={spot && screen.width >= WIDE ? placeOf(spot, screen) : [SHEET, { maxHeight: screen.height * 0.75 }]}
          >
            <Paint
              body={tone ? skin.body : flat(page.ground)}
              rim={flat(fade(panelInk, HAIRLINE))}
              ring={1}
              shadow={skin.shadow}
              boxes={LIFT}
              radius={panelRadius}
              ink={panelInk}
            />
            <Scope tone={tone} ink={panelInk} size={font} inner={Math.max(0, panelRadius - PAD)}>
              <InRow value={false}>
                <ScrollView
                  {...webOnly({ role: 'listbox' })}
                  aria-label={control.label}
                  keyboardShouldPersistTaps="handled"
                  style={{ flexGrow: 0, flexShrink: 1 }}
                  contentContainerStyle={{ padding: PAD }}
                >
                  {options.map((option) => (
                    <Row
                      key={option.value}
                      option={option}
                      selected={option.value === now}
                      ink={panelInk}
                      radius={Math.max(0, panelRadius - PAD)}
                      height={Math.max(44, height)}
                      testID={testID && `${testID}-${option.value}`}
                      hold={(host) => {
                        rows.current.set(option.value, host);
                      }}
                      onPress={() => pick(option)}
                      extra={webOnly({
                        tabIndex: option.value === target ? 0 : -1,
                        onKeyDown: (event: KeyDown) => onRowKey(event, option),
                      })}
                    />
                  ))}
                </ScrollView>
              </InRow>
            </Scope>
          </View>
        </View>
      </Modal>
    </>
  );
}

interface RowProps {
  option: SelectOption;
  selected: boolean;
  ink: string;
  radius: number;
  height: number;
  testID: string | undefined;
  hold: (host: HostInstance | null) => void;
  onPress: () => void;
  extra: object;
}

function Row({ option, selected, ink, radius, height, testID, hold, onPress, extra }: RowProps) {
  const { size } = useTheme();
  const { label, note, icon, disabled } = option;
  return (
    <Pressable
      {...extra}
      ref={hold}
      role="option"
      aria-selected={selected}
      aria-label={onWeb ? undefined : [label, note].filter(Boolean).join(', ')}
      disabled={disabled}
      testID={testID}
      onPress={onPress}
      radius={radius}
      ink={ink}
      ring={-3}
      sink={0}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: size * 0.6,
        minHeight: height,
        paddingVertical: 6,
        paddingHorizontal: Math.max(10, radius * 0.5),
      }}
    >
      {icon}
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
        <Text weight={selected ? 700 : undefined}>{label}</Text>
        {note !== undefined && (
          <Text scale="s" weight={400}>
            {note}
          </Text>
        )}
      </View>
      {selected && <Glyph name="check" size={size * 1.2} />}
    </Pressable>
  );
}
