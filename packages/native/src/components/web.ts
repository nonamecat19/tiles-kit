import { I18nManager, Platform, StyleSheet } from 'react-native';

export const onWeb = Platform.OS === 'web';

export const webOnly = (props: Record<string, unknown>): object => (onWeb ? props : {});

export const { through } = StyleSheet.create({ through: { pointerEvents: 'box-none' } });

export interface PageNode {
  readonly isConnected: boolean;
  focus(options?: { preventScroll?: boolean }): void;
  contains(other: PageNode | null): boolean;
  querySelectorAll(selector: string): Iterable<PageNode>;
  getAttribute(name: string): string | null;
  readonly textContent: string | null;
}

interface Browser {
  document?: { activeElement: PageNode | null; body: PageNode };
  getComputedStyle?: (node: PageNode) => { direction: string };
}

const browser = globalThis as unknown as Browser;

export const nodeOf = (host: unknown): PageNode | null => (onWeb ? (host as PageNode | null) : null);

export function focusedNode(): PageNode | null {
  const page = onWeb ? browser.document : undefined;
  return page && page.activeElement !== page.body ? page.activeElement : null;
}

export const isRtl = (host: unknown): boolean => {
  const node = nodeOf(host);
  return node ? browser.getComputedStyle?.(node).direction === 'rtl' : I18nManager.isRTL;
};
