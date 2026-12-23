import { isElement } from '../dom/target';
import { SETTING_NAMES } from '../settings';

const TILE_ATTRIBUTES = [
  'data-tile',
  'data-w',
  'data-h',
  'data-cut',
  'data-cut-w',
  'data-cut-h',
  'data-slot',
  'data-area',
  'data-mat',
];
const WALL_ATTRIBUTES = SETTING_NAMES.map((name) => `data-${name}`);
const HOST_ATTRIBUTES = ['data-theme', 'data-mode'];

export interface Observers {
  followTheme(): void;
  observeSize(): void;
  takeChanges(): boolean;
  stop(): void;
}

export interface Changes {
  markup(): void;
  size(first: boolean): void;
}

const isTile = (node: Node) => isElement(node) && node.hasAttribute('data-tile');

export function createObservers(el: HTMLElement, changes: Changes): Observers {
  let host: HTMLElement | null = null;
  let parent: HTMLElement | null = null;
  let watching = false;
  let measured = false;

  const matters = (r: MutationRecord): boolean => {
    if (r.type === 'childList') return r.target === el && [...r.addedNodes, ...r.removedNodes].some(isTile);
    const name = r.attributeName!;
    if (r.target === host && HOST_ATTRIBUTES.includes(name)) return true;
    if (r.target === el) return WALL_ATTRIBUTES.includes(name);
    return r.target.parentNode === el && TILE_ATTRIBUTES.includes(name);
  };

  const markup = new MutationObserver((records) => {
    if (records.some(matters)) changes.markup();
  });
  const followParent = () => {
    if (el.parentElement === parent) return;
    if (parent) sizes.unobserve(parent);
    parent = el.parentElement;
    if (parent) sizes.observe(parent);
  };
  const sizes = new ResizeObserver(() => {
    followParent();
    const first = !measured;
    measured = true;
    changes.size(first);
  });

  return {
    followTheme() {
      const found = el.closest<HTMLElement>('[data-theme]');
      if (watching && found === host) return;
      watching = true;
      host = found;
      markup.disconnect();
      const attributeFilter = [...TILE_ATTRIBUTES, ...WALL_ATTRIBUTES, ...(host === el ? HOST_ATTRIBUTES : [])];
      markup.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter });
      if (host && host !== el) markup.observe(host, { attributes: true, attributeFilter: HOST_ATTRIBUTES });
    },
    observeSize() {
      sizes.observe(el);
      followParent();
    },
    takeChanges: () => markup.takeRecords().some(matters),
    stop() {
      markup.disconnect();
      sizes.disconnect();
    },
  };
}
