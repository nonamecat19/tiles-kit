import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useTheme } from '../theme/theme';
import { onWeb } from '../web';

export function useMove(to: number, { native = true, duration = 160 } = {}): Animated.Value {
  const { reducedMotion } = useTheme();
  const [value] = useState(() => new Animated.Value(to));
  useEffect(() => {
    if (reducedMotion) {
      value.setValue(to);
      return;
    }
    const move = Animated.timing(value, {
      toValue: to,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: native && !onWeb,
    });
    move.start();
    return () => move.stop();
  }, [value, to, duration, native, reducedMotion]);
  return value;
}
