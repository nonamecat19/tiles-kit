import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { HostInstance } from 'react-native';
import { isRtl, onWeb } from '../web';

export interface KeyPress {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
}

export function useBackward(ref: RefObject<HostInstance | null>): boolean {
  const [backward, setBackward] = useState(() => isRtl(null));
  useEffect(() => setBackward(isRtl(ref.current)), [ref]);
  return backward;
}

export interface Roving {
  ref: (key: string) => (node: HostInstance | null) => void;
  aim: () => void;
}

export function useRoving(current: () => string, start = false): Roving & { focus: () => void } {
  const nodes = useRef(new Map<string, HostInstance>());
  const wanted = useRef(start);
  const focus = () => {
    const node = onWeb && nodes.current.get(current());
    if (!node) return;
    wanted.current = false;
    node.focus();
  };
  useEffect(() => {
    if (wanted.current) focus();
  });
  return {
    ref: (key) => (node) => {
      if (node) nodes.current.set(key, node);
      else nodes.current.delete(key);
    },
    aim: () => {
      wanted.current = true;
    },
    focus,
  };
}
