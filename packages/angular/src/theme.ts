import { CSP_NONCE, DOCUMENT, DestroyRef, Directive, Injectable, computed, effect, inject, input } from '@angular/core';
import { compileTheme } from '@tiles-kit/themes';
import type { CompiledCss, ThemeDefinition } from '@tiles-kit/themes';
import { flag } from './binding/attributes';

const MARK = 'data-tk-style';

@Injectable({ providedIn: 'root' })
class Styles {
  private readonly document = inject(DOCUMENT);
  private readonly used = new Map<string, { node: HTMLStyleElement; count: number }>();

  hold(styles: readonly CompiledCss[], nonce: string | null): () => void {
    for (const { id, css } of styles) {
      const entry = this.used.get(id) ?? { node: this.find(id) ?? this.make(id, css, nonce), count: 0 };
      entry.count++;
      this.used.set(id, entry);
    }
    return () => styles.forEach(({ id }) => this.release(id));
  }

  private find(id: string): HTMLStyleElement | undefined {
    const all = this.document.head.querySelectorAll<HTMLStyleElement>(`style[${MARK}]`);
    return Array.from(all).find((node) => node.getAttribute(MARK) === id);
  }

  private make(id: string, css: string, nonce: string | null): HTMLStyleElement {
    const node = this.document.createElement('style');
    node.setAttribute(MARK, id);
    if (nonce) node.setAttribute('nonce', nonce);
    node.textContent = css;
    this.document.head.appendChild(node);
    return node;
  }

  private release(id: string): void {
    const entry = this.used.get(id);
    if (!entry || --entry.count) return;
    this.used.delete(id);
    entry.node.remove();
  }
}

@Directive({
  selector: '[tkTheme]',
  host: {
    '[attr.data-theme]': 'compiled().scope',
    '[attr.data-mode]': `mode() ?? 'light'`,
    '[attr.data-page]': `page() ? '' : null`,
  },
})
export class Theme {
  readonly theme = input.required<ThemeDefinition>();
  readonly mode = input<'light' | 'dark'>();
  readonly page = input(undefined, { transform: flag });
  readonly nonce = input<string>();

  protected readonly compiled = computed(() => compileTheme(this.theme()));

  constructor() {
    const styles = inject(Styles);
    const usual = inject(CSP_NONCE, { optional: true });
    let release = () => {};
    effect(() => {
      const old = release;
      release = styles.hold(this.compiled().styles, this.nonce() ?? usual);
      old();
    });
    inject(DestroyRef).onDestroy(() => release());
  }
}
