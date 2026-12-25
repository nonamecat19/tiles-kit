import type { RefObject } from 'react';
import type { HostInstance } from 'react-native';
import { focusedNode } from '../web';

export type Source = RefObject<HostInstance | null>;

let pressed: Source | null = null;

export const rememberPress = (source: Source): void => {
  pressed = source;
};

export const forgetPress = (): void => {
  pressed = null;
};

export function sourceNow(): Source | null {
  if (pressed?.current) return pressed;
  const node = focusedNode();
  return node && { current: node as unknown as HostInstance };
}
