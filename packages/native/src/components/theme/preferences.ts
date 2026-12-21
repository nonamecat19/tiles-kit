import { useEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

interface Media {
  matches: boolean;
  addEventListener(type: 'change', listener: () => void): void;
  removeEventListener(type: 'change', listener: () => void): void;
}

const media = (query: string): Media | null => {
  const { matchMedia } = globalThis as { matchMedia?: (query: string) => Media };
  return Platform.OS === 'web' && matchMedia ? matchMedia(`(${query})`) : null;
};

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      const list = media(query);
      list?.addEventListener('change', listener);
      return () => list?.removeEventListener('change', listener);
    },
    () => media(query)?.matches ?? false,
    () => false,
  );
}

export function useReducedMotion(): boolean {
  const onWeb = useMedia('prefers-reduced-motion: reduce');
  const [onDevice, setOnDevice] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => live && setOnDevice(value));
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setOnDevice);
    return () => {
      live = false;
      listener.remove();
    };
  }, []);
  return onWeb || onDevice;
}
