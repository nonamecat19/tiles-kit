import { untrack } from 'svelte';

function parse(text: string | null | undefined): CSSStyleDeclaration {
  const { style } = document.createElement('i');
  style.cssText = text ?? '';
  return style;
}

function patch(el: HTMLElement, before: string | null | undefined, after: string | null | undefined): void {
  const [old, next] = [parse(before), parse(after)];
  for (const name of old) if (!next.getPropertyValue(name)) el.style.removeProperty(name);
  for (const name of next) {
    const [value, priority] = [next.getPropertyValue(name), next.getPropertyPriority(name)];
    if (value !== old.getPropertyValue(name) || priority !== old.getPropertyPriority(name))
      el.style.setProperty(name, value, priority);
  }
}

export function followStyle(node: () => HTMLElement | undefined, read: () => string | null | undefined): void {
  let last = untrack(read);
  $effect(() => {
    const next = read();
    const el = node();
    if (!el || next === last) return;
    patch(el, last, next);
    last = next;
  });
}
