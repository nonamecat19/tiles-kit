import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { bundle as bundleWith } from '../../binding/test/harness';
import type { Markup } from '../../binding/test/harness';

export { load, press } from '../../binding/test/harness';
export type { Markup, Opened } from '../../binding/test/harness';

export const bundle = (entry: string): Promise<string> => bundleWith(new URL(entry, import.meta.url));

export function render(node: ReactNode): Markup {
  const html = renderToString(node);
  const head = /^(<style[^>]*>[^<]*<\/style>)*/.exec(html)![0];
  return { head, body: html.slice(head.length) };
}
