import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { Ref, RefObject } from 'react';

export const useBrowserEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

export function useLatest<T>(value: T): RefObject<T> {
  const box = useRef(value);
  useBrowserEffect(() => {
    box.current = value;
  });
  return box;
}

const give = <T>(ref: Ref<T> | undefined, value: T | null): (() => void) => {
  if (typeof ref === 'function') {
    const clean = ref(value);
    return typeof clean === 'function' ? clean : () => void ref(null);
  }
  if (ref) ref.current = value;
  return () => {
    if (ref) ref.current = null;
  };
};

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

export function useApi<T>(ref: Ref<T> | undefined, read: () => T | null, deps: readonly unknown[]): void {
  useBrowserEffect(() => {
    const value = read();
    return value ? give(ref, value) : undefined;
  }, [ref, ...deps]);
}

const plain = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export const same = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (!plain(a) || !plain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => key in b && same(a[key], b[key]));
};
