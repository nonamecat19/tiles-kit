import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { HostInstance } from 'react-native';
import { isRtl, webOnly } from '../web';
import { useLatest } from './value';

export interface Member {
  node: HostInstance | null;
  checked: boolean;
  disabled: boolean;
  choose(): void;
}

export interface Roving {
  stop: string | null;
  count: number;
  join(id: string, member: RefObject<Member>): () => void;
  refresh(): void;
  move(id: string, key: string): boolean;
  focus(): void;
}

const FOLLOWS = 4;
const inOrder = (a: unknown, b: unknown): number => {
  const { compareDocumentPosition } = (a ?? {}) as { compareDocumentPosition?: (other: unknown) => number };
  if (!compareDocumentPosition || !b) return 0;
  return compareDocumentPosition.call(a, b) & FOLLOWS ? -1 : 1;
};

const WAYS: Readonly<Record<string, (at: number, last: number, back: 1 | -1) => number>> = {
  ArrowDown: (at) => at + 1,
  ArrowUp: (at) => at - 1,
  ArrowRight: (at, _, back) => at + back,
  ArrowLeft: (at, _, back) => at - back,
};

export function useRoving(): Roving {
  const members = useRef(new Map<string, RefObject<Member>>());
  const [stop, setStop] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const free = useCallback(
    () =>
      [...members.current]
        .map(([id, { current }]) => ({ id, ...current }))
        .filter(({ disabled }) => !disabled)
        .sort((a, b) => inOrder(a.node, b.node)),
    [],
  );
  const refresh = useCallback(() => {
    const open = free();
    setCount(members.current.size);
    setStop((open.find(({ checked }) => checked) ?? open[0])?.id ?? null);
  }, [free]);
  const join = useCallback(
    (id: string, member: RefObject<Member>) => {
      members.current.set(id, member);
      return () => {
        members.current.delete(id);
        refresh();
      };
    },
    [refresh],
  );
  return useMemo(
    () => ({
      stop,
      count,
      refresh,
      focus() {
        (members.current.get(stop ?? '')?.current ?? free()[0])?.node?.focus();
      },
      join,
      move(id, key) {
        const open = free();
        const at = open.findIndex((one) => one.id === id);
        const way = WAYS[key];
        if (!way || at < 0) return false;
        const to = way(at, open.length - 1, isRtl(open[at]!.node) ? -1 : 1);
        const next = open[(to + open.length) % open.length]!;
        next.node?.focus();
        if (next.id !== id) next.choose();
        return true;
      },
    }),
    [stop, count, join, refresh, free],
  );
}

export function useMember(
  group: Roving | null,
  member: Omit<Member, 'node'>,
): { node: RefObject<HostInstance | null>; props: object } {
  const id = useId();
  const node = useRef<HostInstance | null>(null);
  const latest = useLatest<Member>({
    ...member,
    get node() {
      return node.current;
    },
  });
  const [join, refresh] = [group?.join, group?.refresh];
  useLayoutEffect(() => join?.(id, latest), [join, id, latest]);
  useEffect(() => refresh?.(), [refresh, join, member.checked, member.disabled]);
  const props = webOnly({
    tabIndex: (!group || group.stop === null || group.stop === id ? 0 : -1) as 0 | -1,
    onKeyDown: (event: { key: string; preventDefault(): void }) => {
      if (group?.move(id, event.key)) event.preventDefault();
    },
  });
  return { node, props };
}
