import { useRef } from 'react';
import type { ComponentRef, ReactElement, ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import type { ScrollViewProps, StyleProp, ViewProps, ViewStyle } from 'react-native';
import type { Insets } from '../overlays/overlay';
import { Scope, useTheme } from '../theme/theme';
import { onWeb } from '../web';
import { InRow } from './axis';
import { ScrollerContext } from './scroller';
import type { ScrollLock } from './scroller';
import { spaceOf } from './stack';
import type { Space } from './stack';

export interface ScreenProps extends ViewProps {
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean | undefined;
  insets?: Insets | undefined;
  pad?: Space | undefined;
  gap?: Space | undefined;
  maxWidth?: number | undefined;
  keyboardOffset?: number | undefined;
  refreshControl?: ScrollViewProps['refreshControl'];
  contentStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export function Screen({
  header,
  footer,
  scroll = true,
  insets = {},
  pad = 'l',
  gap = 'l',
  maxWidth,
  keyboardOffset = 0,
  refreshControl,
  contentStyle,
  style,
  children,
  ...rest
}: ScreenProps): ReactElement {
  const { page } = useTheme();
  const scroller = useRef<ScrollLock>(null);
  const space = spaceOf(pad);
  const sides = { paddingStart: space + (insets.start ?? 0), paddingEnd: space + (insets.end ?? 0) };
  const middle: ViewStyle = maxWidth === undefined ? {} : { width: '100%', maxWidth, alignSelf: 'center' };
  const [top, bottom] = [insets.top ?? 0, insets.bottom ?? 0];
  const content: StyleProp<ViewStyle> = [
    { flexGrow: 1, gap: spaceOf(gap), paddingTop: space, paddingBottom: space },
    sides,
    header == null && { paddingTop: space + top },
    footer == null && { paddingBottom: space + bottom },
    middle,
    contentStyle,
  ];
  return (
    <KeyboardAvoidingView
      {...(onWeb ? {} : { behavior: 'padding' as const })}
      keyboardVerticalOffset={keyboardOffset}
      {...rest}
      style={[{ flex: 1, minHeight: 0, backgroundColor: page.ground }, style]}
    >
      <Scope ink={page.ink}>
        <InRow value={false}>
          {header != null && (
            <View style={[sides, { paddingTop: space / 2 + top, paddingBottom: space / 2 }, middle]}>{header}</View>
          )}
          {scroll ? (
            <ScrollView
              ref={scroller as Ref<ComponentRef<typeof ScrollView>>}
              keyboardShouldPersistTaps="handled"
              style={{ flex: 1 }}
              contentContainerStyle={content}
              {...(refreshControl ? { refreshControl } : {})}
            >
              <ScrollerContext value={scroller}>{children}</ScrollerContext>
            </ScrollView>
          ) : (
            <View style={[content, { flexShrink: 1, flexBasis: 0, minHeight: 0 }]}>{children}</View>
          )}
          {footer != null && (
            <View style={[sides, { paddingTop: space / 2, paddingBottom: space / 2 + bottom }, middle]}>{footer}</View>
          )}
        </InRow>
      </Scope>
    </KeyboardAvoidingView>
  );
}
