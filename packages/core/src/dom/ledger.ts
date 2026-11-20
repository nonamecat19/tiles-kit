export interface Ledger {
  style(el: HTMLElement, name: string, value: string): void;
  attr(el: HTMLElement, name: string, value: string | null): void;
  restore(el?: HTMLElement): void;
}

export function createLedger(): Ledger {
  const styles = new Map<HTMLElement, Map<string, string>>();
  const attrs = new Map<HTMLElement, Map<string, string | null>>();

  const remember = <T>(book: Map<HTMLElement, Map<string, T>>, el: HTMLElement, name: string, read: () => T) => {
    let page = book.get(el);
    if (!page) book.set(el, (page = new Map()));
    if (!page.has(name)) page.set(name, read());
  };

  const restoreOne = (el: HTMLElement) => {
    for (const [name, value] of styles.get(el) ?? []) {
      if (value) el.style.setProperty(name, value);
      else el.style.removeProperty(name);
    }
    if (styles.delete(el) && el.getAttribute('style') === '') el.removeAttribute('style');
    for (const [name, value] of attrs.get(el) ?? []) {
      if (value === null) el.removeAttribute(name);
      else el.setAttribute(name, value);
    }
    attrs.delete(el);
  };

  return {
    style(el, name, value) {
      remember(styles, el, name, () => el.style.getPropertyValue(name));
      if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
    },
    attr(el, name, value) {
      remember(attrs, el, name, () => el.getAttribute(name));
      if (value === null) el.removeAttribute(name);
      else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    },
    restore(el) {
      if (el) restoreOne(el);
      else for (const one of new Set([...styles.keys(), ...attrs.keys()])) restoreOne(one);
    },
  };
}
