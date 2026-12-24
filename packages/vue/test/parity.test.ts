import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import type { Component } from 'vue';
import * as vue from '../src/index';
import { App } from './app';
import { Controls } from './controls.scenes';
import { DisplayScene } from './display.scenes';
import { DonutScene } from './donut.scene';
import { render } from './harness';
import { Overlays } from './overlays.scenes';
import { Scene } from './scenes';

const inReact = (path: string): Promise<any> => import(fileURLToPath(new URL(path, import.meta.url)));
const { render: renderReact } = await inReact('../../react/test/harness.ts');
const { createElement } = await inReact('../../react/node_modules/react/index.js');

const SPACED = new Set(['aria-describedby', 'for', 'class']);

function tidyTag(tag: string): string {
  const [, open = '', rest = ''] = /^<([\w-]+)([^]*?)\/?>$/.exec(tag)!;
  const attributes = [...rest.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)].map(([, name = '', value = '']) => {
    const key = name.toLowerCase();
    if (key === 'style') return `${key}="${value.split(';').filter(Boolean).sort().join(';')}"`;
    return `${key}="${SPACED.has(key) ? value.split(' ').sort().join(' ') : value}"`;
  });
  return `<${[open, ...attributes.sort()].join(' ')}>`;
}

function tidy(html: string): string[] {
  const ids = new Map<string, string>();
  const known = (id: string) => ids.get(id) ?? (ids.set(id, `id${ids.size}`), ids.get(id)!);
  return html
    .replace(/<style[^]*?<\/style>/g, '')
    .replace(/<!--[^]*?-->/g, '')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/<[a-z][^>]*>/g, tidyTag)
    .replace(/_R_\w*?_(?=[" -])|\bv-\d+(?:-\d+)*(?=[" -])/g, known)
    .split(/(?=<)/);
}

const compare = async (react: unknown, component: Component, props = {}) =>
  expect(tidy((await render(component, props)).body)).toEqual(tidy(renderReact(react).body));

describe('the markup of the server is the one of React', () => {
  test('the whole page', async () => {
    const { App: Page } = await inReact('../../react/test/app.tsx');
    await compare(createElement(Page), App);
  });

  test.each(['board', 'sized', 'plain', 'late', 'awaited', 'described', 'shared', 'press', 'themes', 'parts'])(
    'scene %s',
    async (name) => {
      const { Scene: Shown } = await inReact('../../react/test/scenes.tsx');
      await compare(createElement(Shown, { name, strict: false }), Scene, { name });
    },
  );

  test('display components', async () => {
    const { DisplayScene: Shown } = await inReact('../../react/test/display.scenes.tsx');
    await compare(createElement(Shown), DisplayScene);
  });

  test('controls', async () => {
    const { Controls: Shown } = await inReact('../../react/test/controls.scenes.tsx');
    await compare(createElement(Shown), Controls);
  });

  test('overlays', async () => {
    const { scene } = await inReact('../../react/test/overlays.scenes.tsx');
    await compare(scene, Overlays);
  });

  test('donut', async () => {
    const { DonutScene: Shown } = await inReact('../../react/test/donut.scene.tsx');
    await compare(createElement(Shown), DonutScene);
  });
});

test('the exported names are the ones of React', async () => {
  expect(Object.keys(vue).sort()).toEqual(Object.keys(await inReact('../../react/src/index.ts')).sort());
  const client = Object.keys(await inReact('../../react/src/client.ts'));
  expect([...client, 'Theme'].sort()).toEqual(Object.keys(vue).sort());
});
