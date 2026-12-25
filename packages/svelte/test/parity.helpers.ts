import type { Component } from 'svelte';
import * as kit from '../src/index';
import { render } from './harness';

export interface Piece {
  as: string;
  props?: Readonly<Record<string, unknown>>;
  slots?: Readonly<Record<string, Inside>>;
  inside?: Inside;
  gives?: boolean;
}
export type Inside = Piece | string | readonly (Piece | string)[];

interface React {
  createElement(as: unknown, props: Readonly<Record<string, unknown>> | null, ...children: unknown[]): unknown;
}
interface Writer {
  push(html: string): void;
}
type Print = (to: Writer, props: Record<string, unknown>) => void;

const path = (name: string) => String(new URL(name, import.meta.url));
const load = (name: string) => import(/* @vite-ignore */ path(name)) as Promise<Record<string, unknown>>;
const NAMES: Readonly<Record<string, string>> = { class: 'className', onclick: 'onClick', tabindex: 'tabIndex' };
const list = (inside: Inside): readonly (Piece | string)[] =>
  typeof inside === 'object' && !('as' in inside) ? inside : [inside];
const isTag = (as: string) => /^[a-z]/.test(as);
const mapValues = <A, B>(all: Readonly<Record<string, A>>, map: (one: A) => B) =>
  Object.fromEntries(Object.entries(all).map(([name, one]) => [name, map(one)]));

function forSvelte({ props = {}, slots = {}, inside }: Piece): Record<string, unknown> {
  const { style } = props;
  const text =
    style &&
    Object.entries(style)
      .map(([name, value]) => `${name}:${String(value)}`)
      .join(';');
  return {
    ...props,
    ...(text ? { style: text } : {}),
    ...mapValues(slots, snippet),
    ...(inside && { children: snippet(inside) }),
  };
}

const snippet = (inside: Inside) => (to: Writer, given?: object) => {
  for (const one of list(inside)) {
    if (typeof one === 'string') to.push(one);
    else if (isTag(one.as)) {
      to.push(`<${one.as}>`);
      if (one.inside) snippet(one.inside)(to, given);
      to.push(`</${one.as}>`);
    } else {
      const props = forSvelte(one);
      (kit as unknown as Record<string, Print>)[one.as]!(to, one.gives ? { ...props, ...given } : props);
    }
  }
};

export async function printBoth(): Promise<(piece: Piece) => { react: string; svelte: string }> {
  const react = (await load('../../react/node_modules/react/index.js')) as Partial<React> & { default: React };
  const server = await load('../../react/node_modules/react-dom/server.node.js');
  const parts = await load('../../react/src/index.ts');
  const { createElement } = react.createElement ? (react as React) : react.default;
  const print = (server['renderToString'] ?? (server['default'] as Record<string, unknown>)['renderToString']) as (
    node: unknown,
  ) => string;

  const forReact = (piece: Piece | string, key?: number): unknown => {
    if (typeof piece === 'string') return piece;
    const { as, props = {}, slots = {}, inside } = piece;
    const named = Object.fromEntries(Object.entries(props).map(([name, value]) => [NAMES[name] ?? name, value]));
    const children = inside === undefined ? [] : list(inside).map((one) => forReact(one));
    return createElement(
      isTag(as) ? as : parts[as],
      { ...named, ...mapValues(slots, (one) => list(one).map((part, i) => forReact(part, i))[0]), key },
      ...children,
    );
  };
  return (piece) => ({
    react: tidy(print(forReact(piece))),
    svelte: tidy(render(kit[piece.as as 'Button'] as Component<any>, forSvelte(piece)).body),
  });
}

const BLOCK = 'div|p|ul|li|h[1-6]|form|hr|fieldset|legend|dialog|details|summary|figure|figcaption|datalist';
const STYLE = / style="([^"]*)"/;

function tidyTag(tag: string): string {
  const [, open, name, attributes] = /^<(\/?)([\w-]+)([^]*?)\/?>$/.exec(tag)!;
  const all = [...attributes!.matchAll(/([^\s=]+)="([^"]*)"/g)].map(
    ([, key, value]) => ` ${key!.toLowerCase()}="${value}"`,
  );
  return `<${open}${name}${all
    .sort()
    .join('')
    .replace(STYLE, (_, css: string) => {
      const rules = css.split(/;(?![^(]*\))/).map((rule) => rule.trim().replace(/:\s+/, ':'));
      return ` style="${rules.filter(Boolean).join(';')}"`;
    })}>`;
}

export function tidy(html: string): string {
  const ids: string[] = [];
  return html
    .replace(/<style[^>]*>[^<]*<\/style>|<link [^>]*rel="preload"[^>]*>/g, '')
    .replace(/<!--[^]*?-->/g, '')
    .replace(/<[^>]+>/g, tidyTag)
    .replace(new RegExp(`\\s*(</?(?:${BLOCK})\\b[^>]*>)\\s*`, 'g'), '$1')
    .replace(/\b(?:s\d+|_R_\w*_)(?=[\s"-])/g, (id) => {
      if (!ids.includes(id)) ids.push(id);
      return `id${ids.indexOf(id)}`;
    });
}
