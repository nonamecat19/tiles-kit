export const isElement = (node: unknown): node is HTMLElement =>
  typeof node === 'object' && node !== null && (node as Node).nodeType === 1;

export function resolveTarget(name: string, target: HTMLElement | string): HTMLElement {
  if (typeof target === 'string') {
    const found = document.querySelector<HTMLElement>(target);
    if (found) return found;
    throw new TypeError(`tiles-kit: ${name}() found no element for "${target}"`);
  }
  if (isElement(target)) return target;
  const got = target === null ? 'null' : typeof target;
  throw new TypeError(
    `tiles-kit: ${name}() needs an element, got ${got}. Check the selector and that the script runs after the markup.`,
  );
}
