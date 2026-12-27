import { useId, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { HostInstance, StyleProp, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { Button, HEIGHTS, controlRadius } from '../controls/button';
import { useControl } from '../controls/field';
import type { ControlProps } from '../controls/field';
import { Glyph } from '../controls/glyph';
import { Pressable } from '../controls/pressable';
import { frameOf } from '../controls/textbox';
import { InRow } from '../layout/axis';
import { Paint } from '../surface/paint';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Scope, useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';

export interface TriggerLook extends ControlProps {
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  disabled?: boolean | undefined;
  clearable?: boolean | undefined;
  placeholder?: string | undefined;
  testID?: string | undefined;
  style?: StyleProp<ViewStyle>;
}

export interface TriggerProps extends TriggerLook {
  text: string;
  hint: string;
  clear: string;
  icon: ReactNode;
  open: boolean;
  onOpen: () => void;
  onClear: () => void;
}

export function Trigger(props: TriggerProps): ReactElement {
  const { tone, scale = 'm', disabled = false, required = false, placeholder, testID, style, ...others } = props;
  const { clearable = !required, text, hint, clear, icon, open, onOpen, onClear, ...own } = others;
  const theme = useTheme(tone);
  const node = useRef<HostInstance>(null);
  const [hovered, setHovered] = useState(false);
  const clearId = useId();
  const { spoken, label, invalid } = useControl({ ...own, required }, () => node.current?.focus());
  const { ink, paint } = frameOf(theme, {
    toned: tone !== undefined,
    hovered: hovered && !disabled,
    invalid,
    focused: open,
  });
  const radius = controlRadius(theme.skin, theme.inner);
  const height = HEIGHTS[scale];
  const font = theme.size * SCALES[scale];
  const side = Math.min(HEIGHTS.m, height - 8);
  const isClearShown = clearable && text !== '' && !disabled;
  const words = text || placeholder || hint;
  const field = (spoken as { 'aria-labelledby'?: string })['aria-labelledby'];
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', minHeight: height, minWidth: 0, alignSelf: 'stretch' },
        style,
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }, disabled && { opacity: 0.5 }]}>
        <Paint {...paint} radius={radius} ink={ink} />
      </View>
      <Scope tone={tone} ink={ink} size={font} inner={Math.max(0, radius - 4)}>
        <Pressable
          {...spoken}
          {...(onWeb
            ? webOnly({
                'aria-haspopup': 'dialog',
                'aria-expanded': open,
                onKeyDown: (event: { key: string; preventDefault: () => void }) => {
                  if (event.key !== 'ArrowDown' || disabled) return;
                  event.preventDefault();
                  onOpen();
                },
              })
            : { 'aria-label': [label, words].filter(Boolean).join(', '), 'aria-expanded': open })}
          ref={node}
          testID={testID}
          role={(onWeb ? 'combobox' : 'button') as 'button'}
          disabled={disabled}
          radius={radius}
          ink={ink}
          sink={0}
          onPress={onOpen}
          onHoverIn={() => setHovered(true)}
          onHoverOut={() => setHovered(false)}
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              flexGrow: 1,
              flexShrink: 1,
              minWidth: 0,
              minHeight: height,
              gap: font * 0.55,
              paddingHorizontal: Math.max(14, radius * 0.7),
              paddingVertical: font * 0.4,
            },
          ]}
        >
          {icon}
          <InRow value>
            <Text style={[{ fontSize: Math.max(16, font), flexGrow: 1 }, text === '' && { fontStyle: 'italic' }]}>
              {words}
            </Text>
          </InRow>
        </Pressable>
        {isClearShown && (
          <Button
            look="plain"
            icon
            id={clearId}
            {...(onWeb && field
              ? { 'aria-label': clear, 'aria-labelledby': `${clearId} ${field}` }
              : { 'aria-label': label ? `${clear}, ${label}` : clear })}
            onPress={() => {
              if (onWeb) node.current?.focus();
              onClear();
            }}
            style={{ width: side, height: side, marginHorizontal: 4 }}
          >
            <Glyph name="clear" />
          </Button>
        )}
      </Scope>
    </View>
  );
}
