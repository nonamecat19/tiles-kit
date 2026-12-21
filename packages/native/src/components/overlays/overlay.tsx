import { memo, useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import type { HostInstance } from 'react-native';
import { InRow } from '../layout/axis';
import { useTheme } from '../theme/theme';
import { focusedNode, nodeOf, onWeb, through, webOnly } from '../web';
import { ToastHost } from './toasts';

export interface Insets {
  top?: number | undefined;
  bottom?: number | undefined;
  start?: number | undefined;
  end?: number | undefined;
}

export interface OverlayProps {
  open: boolean;
  onRequestClose: () => void;
  onVeilPress?: (() => void) | undefined;
  onClosed?: (() => void) | undefined;
  veil?: boolean | undefined;
  label?: string | undefined;
  labelledBy?: string | undefined;
  describedBy?: string | undefined;
  children: (shown: Animated.Value) => ReactNode;
}

const VEIL = 'rgba(0, 0, 0, 0.5)';
const SECONDS = 0.18;
const REPORTS = onWeb || Platform.OS === 'ios';

function usePresence(open: boolean, onGone: () => void) {
  const { reducedMotion } = useTheme();
  const [present, setPresent] = useState(open);
  const [shown] = useState(() => new Animated.Value(0));
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  if (open && !present) setPresent(true);
  useEffect(() => {
    if (!present) return;
    const toValue = open ? 1 : 0;
    const finish = () => {
      if (open) return;
      setPresent(false);
      if (!REPORTS) gone.current();
    };
    if (reducedMotion) {
      shown.setValue(toValue);
      finish();
      return;
    }
    const easing = open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad);
    const move = Animated.timing(shown, { toValue, duration: SECONDS * 1000, easing, useNativeDriver: !onWeb });
    move.start(({ finished }) => finished && finish());
    return () => move.stop();
  }, [open, present, reducedMotion, shown]);
  return { present, shown };
}

const Still = memo(
  function Still({ children }: { still: boolean; children: ReactNode }) {
    return <>{children}</>;
  },
  (_, next) => next.still,
);

function FocusReturn() {
  const [back] = useState(focusedNode);
  const live = useRef(false);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      setTimeout(() => {
        if (!live.current && back?.isConnected && !focusedNode()) back.focus({ preventScroll: true });
      }, 0);
    };
  }, [back]);
  return null;
}

export function Overlay({
  open,
  onRequestClose,
  onVeilPress,
  onClosed,
  veil = true,
  label,
  labelledBy,
  describedBy,
  children,
}: OverlayProps): ReactElement {
  const { present, shown } = usePresence(open, () => onClosed?.());
  const room = useRef<HostInstance>(null);
  useEffect(() => {
    const node = nodeOf(room.current);
    if (node) Object.assign(node, { inert: !open });
  }, [open, present]);
  return (
    <Modal
      visible={present}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (open) onRequestClose();
      }}
      onDismiss={() => {
        if (REPORTS) onClosed?.();
      }}
      {...webOnly({
        'aria-label': label,
        'aria-labelledby': label === undefined ? labelledBy : undefined,
        'aria-describedby': describedBy,
      })}
    >
      <FocusReturn />
      <KeyboardAvoidingView {...(onWeb ? {} : { behavior: 'padding' as const })} style={{ flex: 1 }}>
        <Animated.View
          onStartShouldSetResponder={() => true}
          onResponderRelease={() => open && onVeilPress?.()}
          testID="tk-veil"
          style={[StyleSheet.absoluteFill, veil && { backgroundColor: VEIL }, { opacity: shown }]}
        />
        <View
          ref={room}
          accessibilityViewIsModal
          onAccessibilityEscape={onRequestClose}
          style={[{ flex: 1 }, open ? through : { pointerEvents: 'none' }]}
        >
          <InRow value={false}>
            <Still still={!open}>{children(shown)}</Still>
          </InRow>
        </View>
        <ToastHost />
      </KeyboardAvoidingView>
    </Modal>
  );
}
