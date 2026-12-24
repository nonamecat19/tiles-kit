import {
  Comment,
  Fragment,
  cloneVNode,
  createTextVNode,
  getCurrentInstance,
  h,
  isVNode,
  normalizeStyle,
  withDirectives,
} from 'vue';
import type { CSSProperties, DirectiveArguments, DirectiveBinding, Slots, StyleValue, VNode, VNodeChild } from 'vue';
import type { As } from './part';

export type Content = readonly VNodeChild[] | string | undefined;

const isEmpty = (node: unknown): boolean => {
  if (node === null || node === undefined || typeof node === 'boolean') return true;
  if (Array.isArray(node)) return node.every(isEmpty);
  if (!isVNode(node)) return false;
  return node.type === Comment || (node.type === Fragment && Array.isArray(node.children) && isEmpty(node.children));
};

export function content(
  slots: Readonly<Slots>,
  name: string,
  fallback?: string | number | null | undefined,
  scope: object = {},
): Content {
  const nodes = slots[name]?.(scope);
  if (nodes && !isEmpty(nodes)) return nodes;
  return fallback === undefined || fallback === null ? undefined : String(fallback);
}

export const list = (value: Content): readonly VNodeChild[] =>
  value === undefined ? [] : typeof value === 'string' ? [value] : value;

export function box(tag: string, attributes: Record<string, unknown>, inside: Content): VNode | null {
  if (inside === undefined) return null;
  return h(tag, attributes, typeof inside === 'string' ? inside : [...inside]);
}

export const element = (as: As, attributes: Record<string, unknown>, inside: readonly VNodeChild[]): VNode =>
  typeof as === 'string' ? h(as, attributes, [...inside]) : h(as, attributes, { default: () => [...inside] });

export function flatten(nodes: readonly unknown[], path = ''): VNode[] {
  return nodes.flatMap((node, i) => {
    if (Array.isArray(node)) return flatten(node, `${path}${i}/`);
    if (typeof node === 'string' || typeof node === 'number') return [createTextVNode(String(node))];
    if (!isVNode(node) || node.type === Comment) return [];
    const key = `${path}${node.key === null ? i : `${typeof node.key} ${String(node.key)}`}`;
    if (node.type === Fragment) return flatten(Array.isArray(node.children) ? node.children : [], `${key}/`);
    return [cloneVNode(node, { key })];
  });
}

export function dressFirst(
  nodes: readonly VNodeChild[],
  dress: (node: VNode) => Record<string, unknown>,
): readonly VNodeChild[] {
  const flat = flatten(nodes);
  const at = flat.findIndex((node) => typeof node.type !== 'symbol');
  return flat.map((node, i) => (i === at ? cloneVNode(node, dress(node)) : node));
}

const taken = new WeakMap<VNode, DirectiveBinding[]>();

export function roots(nodes: VNodeChild[]): VNodeChild[] {
  const own = getCurrentInstance()!.vnode;
  if (own.dirs) taken.set(own, own.dirs);
  const all = taken.get(own);
  if (!all) return nodes;
  own.dirs = null;
  const given = all.map(({ dir, value, arg, modifiers }) => [dir, value, arg, modifiers]) as DirectiveArguments;
  const direct = (node: VNodeChild): VNodeChild => {
    if (Array.isArray(node)) return node.map((one) => direct(one as VNodeChild));
    return isVNode(node) && typeof node.type !== 'symbol' ? withDirectives(node, given) : node;
  };
  return nodes.map(direct);
}

export function useStyle(): (...parts: readonly unknown[]) => { style?: CSSProperties } {
  let isUsed = false;
  return (...parts) => {
    const style = normalizeStyle(parts as StyleValue[]) as CSSProperties;
    isUsed ||= Object.keys(style).length > 0;
    return isUsed ? { style } : {};
  };
}
