export function keep(el: Element, ...names: string[]): () => void {
  const before = names.map((name) => [name, el.getAttribute(name)] as const);
  return () => {
    for (const [name, value] of before) {
      if (value === null) el.removeAttribute(name);
      else el.setAttribute(name, value);
    }
  };
}
