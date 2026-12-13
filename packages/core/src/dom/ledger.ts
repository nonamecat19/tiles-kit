export interface Ledger {
  style(el: HTMLElement, name: string, value: string): void;
  attr(el: HTMLElement, name: string, value: string | null): void;
  restore(el?: HTMLElement): void;
}

interface StyleEntry {
  original: string;
  written: string | null;
  stored: string;
}

interface Page {
  styles: Map<string, StyleEntry>;
  attrs: Map<string, string | null>;
}

export function createLedger(): Ledger {
  const pages = new Map<HTMLElement, Page>();

  const pageOf = (el: HTMLElement): Page => {
    let page = pages.get(el);
    if (!page) pages.set(el, (page = { styles: new Map(), attrs: new Map() }));
    return page;
  };

  const restoreOne = (el: HTMLElement, { styles, attrs }: Page) => {
    for (const [name, { original }] of styles) {
      if (original) el.style.setProperty(name, original);
      else el.style.removeProperty(name);
    }
    if (styles.size && el.getAttribute('style') === '') el.removeAttribute('style');
    for (const [name, value] of attrs) {
      if (value === null) el.removeAttribute(name);
      else el.setAttribute(name, value);
    }
    pages.delete(el);
  };

  return {
    style(el, name, value) {
      const { styles } = pageOf(el);
      const current = el.style.getPropertyValue(name);
      let entry = styles.get(name);
      if (!entry) styles.set(name, (entry = { original: current, written: null, stored: current }));
      if (current === value || (entry.written === value && entry.stored === current)) return;
      el.style.setProperty(name, value);
      entry.written = value;
      entry.stored = el.style.getPropertyValue(name);
    },
    attr(el, name, value) {
      const { attrs } = pageOf(el);
      const current = el.getAttribute(name);
      if (!attrs.has(name)) attrs.set(name, current);
      if (current === value) return;
      if (value === null) el.removeAttribute(name);
      else el.setAttribute(name, value);
    },
    restore(el) {
      for (const one of el ? [el] : [...pages.keys()]) {
        const page = pages.get(one);
        if (page) restoreOne(one, page);
      }
    },
  };
}
