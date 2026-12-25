import { createContext } from 'react';
import type { RefObject } from 'react';

export interface ScrollLock {
  setNativeProps?: (props: { scrollEnabled: boolean }) => void;
}

export const ScrollerContext = createContext<RefObject<ScrollLock | null> | null>(null);
