interface Entry {
  element: Element;
  dispose: () => void;
  seen: boolean;
}

const entries = new Set<Entry>();
let epoch = 0;

const sweep = () => {
  for (const entry of entries) {
    if (entry.element.isConnected) entry.seen = true;
    else if (entry.seen) {
      entries.delete(entry);
      entry.dispose();
    }
  }
};

export function track<T extends Element>(element: T, dispose: () => void): T {
  entries.add({ element, dispose, seen: false });
  requestAnimationFrame(sweep);
  return element;
}

export function release(element: Element): void {
  for (const entry of entries) {
    if (entry.element !== element && !element.contains(entry.element)) continue;
    entries.delete(entry);
    entry.dispose();
  }
}

export function disposeAll(): void {
  epoch++;
  const all = [...entries];
  entries.clear();
  for (const entry of all) entry.dispose();
}

export function lazy(host: HTMLElement, build: () => HTMLElement): HTMLElement {
  const observer = new IntersectionObserver(
    (records) => {
      if (!records.some((r) => r.isIntersecting)) return;
      observer.disconnect();
      host.replaceChildren(build());
      host.dataset['mounted'] = '';
    },
    { rootMargin: '300px' },
  );
  observer.observe(host);
  return track(host, () => observer.disconnect());
}

export function keep(render: () => HTMLElement): () => HTMLElement {
  let last: { element: HTMLElement; epoch: number } | undefined;
  return () => {
    if (!last?.element.isConnected || last.epoch !== epoch) last = { element: render(), epoch };
    return last.element;
  };
}
