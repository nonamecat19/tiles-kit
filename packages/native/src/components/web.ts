import { I18nManager, Platform, StyleSheet } from 'react-native';

export const onWeb = Platform.OS === 'web';

export const webOnly = (props: Record<string, unknown>): object => (onWeb ? props : {});

export const LEFT = I18nManager.isRTL && I18nManager.doLeftAndRightSwapInRTL ? 'right' : 'left';

export const { through } = StyleSheet.create({ through: { pointerEvents: 'box-none' } });

export interface PageNode {
  readonly isConnected: boolean;
  focus(options?: { preventScroll?: boolean }): void;
  contains(other: PageNode | null): boolean;
  querySelectorAll(selector: string): Iterable<PageNode>;
  getAttribute(name: string): string | null;
  readonly textContent: string | null;
  closest(selector: string): PageNode | null;
  setAttribute(name: string, value: string): void;
}

interface Watcher {
  observe(node: PageNode, options: { attributes: true; attributeFilter: string[] }): void;
  disconnect(): void;
}

interface ListenOptions {
  capture?: boolean;
  passive?: boolean;
}

interface Browser {
  document?: { activeElement: PageNode | null; body: PageNode };
  getComputedStyle?: (node: PageNode) => { direction: string };
  addEventListener?: (type: string, listener: (event: PageEvent) => void, options: ListenOptions) => void;
  removeEventListener?: (type: string, listener: (event: PageEvent) => void, options: ListenOptions) => void;
  MutationObserver?: new (listener: () => void) => Watcher;
}

export interface PageEvent {
  readonly key?: string;
  preventDefault(): void;
  stopPropagation(): void;
}

const browser = globalThis as unknown as Browser;

export const nodeOf = (host: unknown): PageNode | null => (onWeb ? (host as PageNode | null) : null);

export function focusedNode(): PageNode | null {
  const page = onWeb ? browser.document : undefined;
  return page && page.activeElement !== page.body ? page.activeElement : null;
}

export const isRtl = (host: unknown): boolean => {
  const node = nodeOf(host);
  return node ? browser.getComputedStyle?.(node).direction === 'rtl' : Boolean(I18nManager.isRTL);
};

export function listen(
  type: string,
  listener: (event: PageEvent) => void,
  options: ListenOptions = { capture: true },
): () => void {
  if (!onWeb) return () => {};
  browser.addEventListener?.(type, listener, options);
  return () => browser.removeEventListener?.(type, listener, options);
}

export function takeEscape(): void {
  const stop = listen('keyup', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    stop();
  });
}

export const stopScroll = (when: () => boolean): (() => void) =>
  listen('touchmove', (event) => when() && event.preventDefault(), { passive: false });

export function keepRole(node: PageNode | null, from: string, to: string): () => void {
  if (!node || !browser.MutationObserver) return () => {};
  const change = () => {
    if (node.getAttribute('role') === from) node.setAttribute('role', to);
  };
  const watch = new browser.MutationObserver(change);
  watch.observe(node, { attributes: true, attributeFilter: ['role'] });
  change();
  return () => watch.disconnect();
}

export const byTouch = (event: { nativeEvent: unknown }): boolean =>
  !onWeb || String((event.nativeEvent as { type?: string }).type).startsWith('touch');
