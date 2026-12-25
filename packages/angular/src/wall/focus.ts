export interface FocusKeeper {
  mend(): void;
  stop(): void;
}

export function keepFocus(el: HTMLElement): FocusKeeper {
  const root = el.getRootNode() as Document | ShadowRoot;
  const page = el.ownerDocument;
  const inside = () => (el.contains(root.activeElement) ? (root.activeElement as HTMLElement) : null);
  let last = inside();

  const mend = (records: readonly MutationRecord[]) => {
    const tile = last;
    if (!tile || !records.some(({ removedNodes }) => [...removedNodes].some((node) => node.contains(tile)))) return;
    const { activeElement } = page;
    if ((activeElement === null || activeElement === page.body) && el.contains(tile))
      tile.focus({ preventScroll: true });
    last = inside();
  };
  const watcher = new MutationObserver(mend);
  const check = () => mend(watcher.takeRecords());
  const enter = () => {
    last = inside();
  };
  const leave = () =>
    queueMicrotask(() => {
      check();
      last = inside();
    });

  watcher.observe(el, { childList: true });
  el.addEventListener('focusin', enter);
  el.addEventListener('focusout', leave);
  return {
    mend: check,
    stop() {
      watcher.disconnect();
      el.removeEventListener('focusin', enter);
      el.removeEventListener('focusout', leave);
    },
  };
}
