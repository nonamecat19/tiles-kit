export type Child = Node | string | number | null | undefined | false;
export type Attrs = Record<string, string | number | boolean | null | undefined | ((event: never) => void)>;

const SVG = 'http://www.w3.org/2000/svg';

export const present = (children: readonly Child[]): (Node | string)[] =>
  children.flatMap((c) => (c === null || c === undefined || c === false ? [] : [c instanceof Node ? c : String(c)]));

export function setAttrs<T extends Element>(node: T, attrs: Attrs): T {
  for (const [name, value] of Object.entries(attrs)) {
    if (typeof value === 'function') node.addEventListener(name, value as unknown as EventListener);
    else if (value === null || value === undefined || value === false) node.removeAttribute(name);
    else node.setAttribute(name, value === true ? '' : String(value));
  }
  return node;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = setAttrs(document.createElement(tag), attrs);
  node.append(...present(children));
  return node;
}

export function s<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): SVGElementTagNameMap[K] {
  const node = setAttrs(document.createElementNS(SVG, tag), attrs) as SVGElementTagNameMap[K];
  node.append(...present(children));
  return node;
}

let count = 0;
export const uid = (prefix = 'lab'): string => `${prefix}-${++count}`;

export const round = (value: number, digits = 2): number => Number(value.toFixed(digits));
