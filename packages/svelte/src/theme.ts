import { getContext, setContext } from 'svelte';
import type { CompiledCss } from '@tiles-kit/themes';

export interface PrintedStyles {
  has(id: string): boolean;
}

const KEY = Symbol('tiles-kit theme');
export const givePrinted = (printed: PrintedStyles): PrintedStyles => setContext(KEY, printed);
export const findPrinted = (): PrintedStyles | undefined => getContext(KEY);

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

export const printStyles = (styles: readonly CompiledCss[], nonce: string | null | undefined): string =>
  styles
    .map(({ id, css }) => {
      const mark = nonce == null ? '' : ` nonce="${escape(nonce)}"`;
      return `<style data-tiles-kit="${escape(id)}"${mark}>${css}</style>`;
    })
    .join('');
