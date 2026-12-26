import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { onWeb } from '../web';

export function useEase(to: number, duration: number): Animated.Value {
  const [value] = useState(() => new Animated.Value(to));
  const aim = useRef(to);
  useEffect(() => {
    if (aim.current === to) return;
    aim.current = to;
    if (!duration) {
      value.setValue(to);
      return;
    }
    Animated.timing(value, { toValue: to, duration, easing: Easing.out(Easing.quad), useNativeDriver: !onWeb }).start();
  }, [value, to, duration]);
  useEffect(() => () => value.stopAnimation(), [value]);
  return value;
}
