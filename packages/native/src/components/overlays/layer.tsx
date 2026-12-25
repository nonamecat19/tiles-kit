import { Fragment, createContext, useContext, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

export type Put = (key: string, node: ReactNode) => void;

const LayerContext = createContext<Put | null>(null);

export const useLayer = (): Put | null => useContext(LayerContext);

export function LayerHost({ children }: { children: ReactNode }): ReactElement {
  const [nodes, setNodes] = useState<ReadonlyMap<string, ReactNode>>(() => new Map());
  const [put] = useState(
    (): Put => (key, node) =>
      setNodes((now) => {
        if (node === null && !now.has(key)) return now;
        const next = new Map(now);
        if (node === null) next.delete(key);
        else next.set(key, node);
        return next;
      }),
  );
  return (
    <LayerContext value={put}>
      {children}
      {[...nodes].map(([key, node]) => (
        <Fragment key={key}>{node}</Fragment>
      ))}
    </LayerContext>
  );
}

interface Shown {
  hide: () => void;
}

const WARM = 400;
let current: Shown | null = null;
let hiddenAt = -Infinity;

export const isWarm = (): boolean => current !== null || Date.now() - hiddenAt < WARM;

export function showOnly(next: Shown): void {
  if (current === next) return;
  current?.hide();
  current = next;
}

export function dropShown(shown: Shown): void {
  if (current !== shown) return;
  current = null;
  hiddenAt = Date.now();
}

export const hideShown = (): void => current?.hide();
