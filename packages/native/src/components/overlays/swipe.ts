import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder } from 'react-native';
import type { GestureResponderHandlers, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useLatest } from '../controls/value';
import { useTheme } from '../theme/theme';
import { byTouch, isRtl, onWeb, stopScroll } from '../web';
import { START, leaves, wayOf } from './way';
import type { SwipeSide } from './way';

export interface Swipe {
  drag: Animated.Value;
  handlers: Partial<GestureResponderHandlers>;
  onScroll: ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) | undefined;
  measure: (size: { width: number; height: number }) => void;
  take: () => { x: number; y: number };
}

export function useSwipe(input: {
  open: boolean;
  side: SwipeSide | undefined;
  can: boolean;
  leave: () => void;
}): Swipe {
  const { open, side } = input;
  const { reducedMotion } = useTheme();
  const latest = useLatest({ ...input, reducedMotion });
  const top = useRef(0);
  const size = useRef({ width: 0, height: 0 });
  const [drag] = useState(() => new Animated.Value(0));
  const isHeld = useRef(false);
  const at = useRef(0);
  useEffect(() => (open && side ? stopScroll(() => isHeld.current) : undefined), [open, side]);
  useEffect(() => {
    if (!open) return;
    drag.stopAnimation();
    drag.setValue(0);
    top.current = 0;
  }, [open, drag]);

  const [responder] = useState(() => {
    let way: 1 | -1 = 1;
    const rest = () => {
      at.current = 0;
      if (latest.current.reducedMotion) drag.setValue(0);
      else Animated.spring(drag, { toValue: 0, bounciness: 0, speed: 20, useNativeDriver: !onWeb }).start();
    };
    const along = ({ dx, dy }: { dx: number; dy: number }) => {
      const { side: now } = latest.current;
      if (!now) return 0;
      return now === 'bottom' ? dy : dx * way;
    };
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (event, move) => {
        const now = latest.current;
        if (!now.side || !now.can || !now.open || move.numberActiveTouches > 1) return false;
        if (!byTouch(event)) return false;
        way = wayOf(now.side, isRtl(event.currentTarget));
        const upright = now.side === 'bottom';
        const [main, cross] = upright ? [move.dy, move.dx] : [move.dx, move.dy];
        return along(move) > START && Math.abs(main) > Math.abs(cross) * 1.5 && (!upright || top.current <= 0);
      },
      onPanResponderGrant: () => {
        isHeld.current = true;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, move) => {
        const { side: now } = latest.current;
        const distance = Math.max(0, along(move));
        at.current = now === 'bottom' ? distance : distance * way;
        drag.setValue(at.current);
      },
      onPanResponderRelease: (_, move) => {
        isHeld.current = false;
        const { side: now, leave } = latest.current;
        const upright = now === 'bottom';
        const speed = upright ? move.vy : move.vx * way;
        const length = upright ? size.current.height : size.current.width;
        if (!leaves(along(move), speed, length)) {
          rest();
          return;
        }
        leave();
        setTimeout(() => {
          if (latest.current.open) rest();
        });
      },
      onPanResponderTerminate: () => {
        isHeld.current = false;
        rest();
      },
    });
  });
  return {
    drag,
    handlers: side ? responder.panHandlers : {},
    onScroll: side === 'bottom' ? (event) => (top.current = event.nativeEvent.contentOffset.y) : undefined,
    measure: (next) => {
      size.current = next;
    },
    take() {
      const distance = at.current;
      at.current = 0;
      drag.stopAnimation();
      drag.setValue(0);
      return side === 'bottom' ? { x: 0, y: distance } : { x: distance, y: 0 };
    },
  };
}
