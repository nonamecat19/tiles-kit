import { cloneElement, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Animated, useWindowDimensions } from 'react-native';
import type { GestureResponderEvent, HostInstance, ViewProps } from 'react-native';
import type { PressableProps } from '../controls/pressable';
import { LEFT, isRtl, webOnly } from '../web';
import type { Insets } from './overlay';
import { EDGE, spotOf } from './spot';
import type { Anchor, FloatAlign, FloatSide } from './spot';

export interface FloatPoint {
  readonly x: number;
  readonly y: number;
}

export interface FloatApi {
  readonly isOpen: boolean;
  open(from?: HostInstance | FloatPoint | null): void;
  close(): void;
}

export interface TriggerKey {
  key: string;
  defaultPrevented: boolean;
  preventDefault: () => void;
}

export interface FloatTriggerProps {
  onPress?: PressableProps['onPress'];
  ref?: Ref<HostInstance> | undefined;
}

export interface FloatInput {
  trigger?: ReactElement<FloatTriggerProps> | undefined;
  onKeyDown?: ((event: TriggerKey) => void) | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  api?: Ref<FloatApi> | undefined;
  measured: (hasPlace: boolean) => boolean;
  popup: string;
}

export interface FloatState {
  isOpen: boolean;
  anchor: Anchor | null;
  hasPlace: boolean;
  change(open: boolean): void;
  trigger: ReactElement | null;
}

const isPoint = (from: HostInstance | FloatPoint): from is FloatPoint => !('measureInWindow' in from) && 'x' in from;

export function useFloat(input: FloatInput): FloatState {
  const { trigger, open, onOpenChange, api, measured, popup, onKeyDown } = input;
  const window = useWindowDimensions();
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [from, setFrom] = useState<HostInstance | FloatPoint | null>(null);
  const host = useRef<HostInstance | null>(null);
  const hasPlace = from !== null || trigger !== undefined;
  const isMeasured = measured(hasPlace);

  const change = (next: boolean) => {
    setOwn(next);
    if (next !== isOpen) onOpenChange?.(next);
  };
  useImperativeHandle(api, () => ({
    isOpen,
    open(at = null) {
      if (isOpen && at === null) return;
      setFrom(at);
      change(true);
    },
    close: () => change(false),
  }));
  useEffect(() => {
    if (!isOpen || !isMeasured) return;
    if (from && isPoint(from)) {
      setAnchor({ x: from.x, y: from.y, w: 0, h: 0, rtl: isRtl(host.current) });
      return;
    }
    const node = from ?? host.current;
    if (!node) {
      setAnchor({ x: window.width / 2, y: window.height / 2, w: 0, h: 0, rtl: isRtl(null) });
      return;
    }
    node.measureInWindow((x, y, w, h) => setAnchor({ x, y, w, h, rtl: isRtl(node) }));
  }, [isOpen, isMeasured, from, window.width, window.height]);

  const attach = (node: HostInstance | null) => {
    host.current = node;
    const ref = trigger?.props.ref;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  const press = (event: GestureResponderEvent) => {
    trigger?.props.onPress?.(event);
    if (!isOpen) setFrom(null);
    change(!isOpen);
  };
  return {
    isOpen,
    anchor,
    hasPlace,
    change,
    trigger:
      trigger === undefined
        ? null
        : cloneElement(trigger, {
            ...webOnly({
              'aria-haspopup': popup,
              ...(onKeyDown && {
                onKeyDown(event: TriggerKey) {
                  (trigger.props as { onKeyDown?: (event: TriggerKey) => void }).onKeyDown?.(event);
                  onKeyDown(event);
                },
              }),
            }),
            ref: attach,
            onPress: press,
            'aria-expanded': isOpen,
          } as FloatTriggerProps),
  };
}

export interface PlacedProps extends ViewProps {
  anchor: Anchor;
  shown: Animated.Value;
  side: FloatSide;
  align: FloatAlign;
  gap: number;
  insets?: Insets | undefined;
  width: number;
  children: ReactNode;
}

export function Placed({
  anchor,
  shown,
  side,
  align,
  gap,
  insets = {},
  width,
  style,
  children,
  ...rest
}: PlacedProps): ReactElement {
  const window = useWindowDimensions();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [near, far] = [EDGE + (insets.start ?? 0), EDGE + (insets.end ?? 0)];
  const frame = {
    top: EDGE + (insets.top ?? 0),
    bottom: window.height - EDGE - (insets.bottom ?? 0),
    left: anchor.rtl ? far : near,
    right: window.width - (anchor.rtl ? near : far),
  };
  const spot = spotOf(anchor, size, { side, align, gap }, frame);
  return (
    <Animated.View
      {...rest}
      onLayout={({ nativeEvent: { layout } }) => {
        const next = { w: layout.width, h: layout.height };
        setSize((now) => (now?.w === next.w && now.h === next.h ? now : next));
      }}
      style={[
        {
          position: 'absolute',
          [LEFT]: spot.left,
          maxWidth: Math.min(width, frame.right - frame.left),
          maxHeight: Math.max(120, spot.room),
        },
        spot.side === 'top' ? { bottom: window.height - anchor.y + gap } : { top: spot.top },
        style,
        { opacity: size ? shown : 0 },
      ]}
    >
      {children}
    </Animated.View>
  );
}
