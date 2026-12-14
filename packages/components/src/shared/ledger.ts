type Styled = Element & ElementCSSInlineStyle;
type Reference = 'aria-describedby' | 'aria-labelledby';

export interface Ledger {
  attr(node: Element, name: string, value: string | null): void;
  style(node: Styled, name: string, value: string | null): void;
  text(node: Element, value: string): void;
  refer(node: Element, name: Reference, id: string): void;
  unrefer(node: Element, name: Reference, id: string): void;
  reset(node: Element, name: string): void;
  undo(run: () => void): void;
  restore(): void;
}

const write = (node: Element, name: string, value: string | null) => {
  if (node.getAttribute(name) === value) return;
  if (value === null) node.removeAttribute(name);
  else node.setAttribute(name, value);
};

const words = (text: string | null) => (text ?? '').split(/\s+/).filter(Boolean);

const sameStyle = (a: CSSStyleDeclaration, b: CSSStyleDeclaration) =>
  a.length === b.length &&
  [...a].every(
    (name) =>
      a.getPropertyValue(name) === b.getPropertyValue(name) &&
      a.getPropertyPriority(name) === b.getPropertyPriority(name),
  );

export function ledger(): Ledger {
  const steps: (() => void)[] = [];
  const kept = new Map<Element, Map<string, () => void>>();
  const styles = new Map<Element, string | null>();
  const links = new Map<Element, Map<string, Set<string>>>();

  const once = (node: Element, key: string, record: () => () => void) => {
    let own = kept.get(node);
    if (!own) kept.set(node, (own = new Map()));
    if (own.has(key)) return;
    const back = record();
    own.set(key, back);
    steps.push(back);
  };

  const tidy = (node: Styled) => {
    const raw = styles.get(node) ?? null;
    if (raw === null) {
      if (node.getAttribute('style') === '') node.removeAttribute('style');
      return;
    }
    const probe = node.ownerDocument.createElement('i');
    probe.style.cssText = raw;
    if (sameStyle(probe.style, node.style)) write(node, 'style', raw);
  };

  const link = (node: Element, name: Reference, id: string, on: boolean) => {
    once(node, `link ${name}`, () => {
      const raw = node.getAttribute(name);
      const base = words(raw);
      const touched = new Set<string>();
      let own = links.get(node);
      if (!own) links.set(node, (own = new Map()));
      own.set(name, touched);
      return () => {
        const rest = words(node.getAttribute(name)).filter((one) => !touched.has(one) || base.includes(one));
        for (const one of touched) if (base.includes(one) && !rest.includes(one)) rest.push(one);
        const same = rest.length === base.length && rest.every((one) => base.includes(one));
        write(node, name, same ? raw : rest.join(' ') || null);
      };
    });
    const now = words(node.getAttribute(name));
    if (now.includes(id) === on) return;
    links.get(node)!.get(name)!.add(id);
    write(node, name, (on ? [...now, id] : now.filter((one) => one !== id)).join(' ') || null);
  };

  return {
    attr(node, name, value) {
      once(node, `attr ${name}`, () => {
        const old = node.getAttribute(name);
        return () => write(node, name, old);
      });
      write(node, name, value);
    },
    style(node, name, value) {
      if (!styles.has(node)) styles.set(node, node.getAttribute('style'));
      once(node, `style ${name}`, () => {
        const old = node.style.getPropertyValue(name);
        const priority = node.style.getPropertyPriority(name);
        return () => {
          if (old) node.style.setProperty(name, old, priority);
          else node.style.removeProperty(name);
          tidy(node);
        };
      });
      if (value === null) {
        node.style.removeProperty(name);
        tidy(node);
      } else if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
    },
    text(node, value) {
      once(node, 'text', () => {
        const old = [...node.childNodes];
        return () => {
          if (old.length !== node.childNodes.length || old.some((one, i) => one !== node.childNodes[i]))
            node.replaceChildren(...old);
        };
      });
      if (node.textContent !== value) node.textContent = value;
    },
    refer: (node, name, id) => link(node, name, id, true),
    unrefer: (node, name, id) => link(node, name, id, false),
    reset: (node, name) => kept.get(node)?.get(`attr ${name}`)?.(),
    undo: (run) => void steps.push(run),
    restore() {
      for (const back of steps.splice(0).reverse()) back();
    },
  };
}
