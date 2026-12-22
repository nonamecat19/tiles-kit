import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { LayoutChangeEvent } from 'react-native';

interface Measured {
  getBoundingClientRect?: () => { width: number };
}

export interface Width<T> {
  width: number | null;
  props: { ref: RefObject<T | null>; onLayout: (event: LayoutChangeEvent) => void };
}

export function useWidth<T>(): Width<T> {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const read = useCallback((told?: number) => {
    const now = (ref.current as Measured | null)?.getBoundingClientRect?.().width || told;
    if (now) setWidth(now);
  }, []);
  useLayoutEffect(() => read());
  const onLayout = useCallback((event: LayoutChangeEvent) => read(event.nativeEvent.layout.width), [read]);
  return { width, props: { ref, onLayout } };
}
