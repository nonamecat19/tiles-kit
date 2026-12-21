import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { onWeb } from '../web';

export interface LoopOptions {
  seconds: number;
  back?: boolean | undefined;
  driver?: boolean | undefined;
}

export function useLoop(running: boolean, { seconds, back = false, driver = true }: LoopOptions): Animated.Value {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!running) return;
    const easing = back ? Easing.inOut(Easing.ease) : Easing.linear;
    const go = (toValue: number) =>
      Animated.timing(value, { toValue, duration: seconds * 1000, easing, useNativeDriver: driver && !onWeb });
    value.setValue(0);
    const run = Animated.loop(back ? Animated.sequence([go(1), go(0)]) : go(1));
    run.start();
    return () => run.stop();
  }, [running, seconds, back, driver, value]);
  return value;
}
