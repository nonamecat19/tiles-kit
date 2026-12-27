import { compileTheme } from './index';
import type { Mode, ThemeDefinition } from './index';

export interface ThemeOptions {
  theme?: ThemeDefinition | undefined;
  mode?: Mode | undefined;
  page?: boolean | undefined;
}
export interface AppliedTheme {
  readonly element: HTMLElement;
  set(options: ThemeOptions): this;
  destroy(): void;
}

type Root = Document | ShadowRoot;
interface Sheets {
  readonly base: CSSStyleSheet;
  readonly used: Map<string, { readonly sheet: CSSStyleSheet; count: number }>;
}
const sheets = new WeakMap<Root, Sheets>();
const applied = new WeakMap<HTMLElement, AppliedTheme>();

function hold(root: Root, theme: ThemeDefinition): { scope: string; release(): void } {
  const { scope, styles } = compileTheme(theme);
  const view = ('host' in root ? root.ownerDocument : root).defaultView!;
  const make = (text: string): CSSStyleSheet => {
    const sheet = new view.CSSStyleSheet();
    sheet.replaceSync(text);
    root.adoptedStyleSheets.push(sheet);
    return sheet;
  };
  const drop = (sheet: CSSStyleSheet) => {
    root.adoptedStyleSheets = root.adoptedStyleSheets.filter((one) => one !== sheet);
  };
  let known = sheets.get(root);
  if (!known) sheets.set(root, (known = { base: make(styles[0].css), used: new Map() }));
  const { base, used } = known;
  const entry = used.get(scope) ?? { sheet: make(styles[1].css), count: 0 };
  entry.count++;
  used.set(scope, entry);
  return {
    scope,
    release() {
      if (--entry.count) return;
      used.delete(scope);
      drop(entry.sheet);
      if (used.size) return;
      drop(base);
      sheets.delete(root);
    },
  };
}

export function applyTheme(
  target: HTMLElement | string,
  options: ThemeOptions & { theme: ThemeDefinition },
): AppliedTheme {
  const element = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!element)
    throw new TypeError(
      typeof target === 'string'
        ? `tiles-kit: applyTheme() found no element for "${target}"`
        : `tiles-kit: applyTheme() needs an element, got ${String(target)}`,
    );
  const known = applied.get(element);
  if (known) return known.set(options);
  const names = ['data-theme', 'data-mode', 'data-page'] as const;
  const before = names.map((name) => element.getAttribute(name));
  const write = (name: string, value: string | null) =>
    value === null ? element.removeAttribute(name) : element.setAttribute(name, value);
  let now = options;
  let held: ReturnType<typeof hold> | undefined;
  let live = true;
  const draw = (wanted: typeof options) => {
    const root = element.getRootNode();
    const next = hold(
      root.nodeType === 11 && 'host' in root ? (root as ShadowRoot) : element.ownerDocument,
      wanted.theme,
    );
    now = wanted;
    write('data-theme', next.scope);
    write('data-mode', now.mode ?? 'light');
    write('data-page', now.page ? '' : null);
    held?.release();
    held = next;
  };
  const api: AppliedTheme = {
    element,
    set(next) {
      if (!live) return api;
      draw({ ...now, ...next, theme: next.theme ?? now.theme });
      return api;
    },
    destroy() {
      if (!live) return;
      live = false;
      applied.delete(element);
      names.forEach((name, i) => write(name, before[i]!));
      held?.release();
    },
  };
  draw(options);
  applied.set(element, api);
  return api;
}
