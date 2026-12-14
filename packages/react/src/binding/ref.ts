import { useCallback, useLayoutEffect, useRef } from 'react';
import type { Ref, RefObject } from 'react';

export function useLatest<T>(value: T): RefObject<T> {
  const box = useRef(value);
  useLayoutEffect(() => {
    box.current = value;
  });
  return box;
}

export function give<T>(ref: Ref<T> | undefined, value: T): () => void {
  if (typeof ref === 'function') {
    const clean = ref(value);
    return typeof clean === 'function' ? clean : () => void ref(null);
  }
  if (ref) ref.current = value;
  return () => {
    if (ref) ref.current = null;
  };
}

export function useNode<T extends Element>(ref: Ref<T> | undefined): [RefObject<T | null>, (node: T) => () => void] {
  const own = useRef<T | null>(null);
  const attach = useCallback(
    (node: T) => {
      own.current = node;
      const clean = give(ref, node);
      return () => {
        own.current = null;
        clean();
      };
    },
    [ref],
  );
  return [own, attach];
}
