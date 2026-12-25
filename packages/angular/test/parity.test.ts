import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, test } from 'vitest';
import { serve } from './harness';

const namesOf = (path: string) => {
  const text = readFileSync(new URL(path, import.meta.url), 'utf8');
  return [...text.matchAll(/export \{([^}]*)\}/g)].flatMap(([, names]) =>
    names!
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
  );
};

const INSTEAD: Record<string, string> = { useNotifications: 'injectNotifications' };
const EXTRA = ['Choice', 'InputBox', 'TooltipFor', 'TriggerFor'];

test('the package has every component of the React one and a short list of its own', () => {
  const wanted = ['Theme', ...namesOf('../../react/src/client.ts')].map((name) => INSTEAD[name] ?? name);
  expect(wanted.length).toBeGreaterThan(50);
  expect(namesOf('../src/index.ts').sort()).toEqual([...wanted, ...EXTRA].sort());
});

const inReact = (path: string): Promise<any> => import(fileURLToPath(new URL(path, import.meta.url)));
const { render: renderReact } = await inReact('../../react/test/harness.ts');
const { createElement } = await inReact('../../react/node_modules/react/index.js');

const SPACED = new Set(['aria-describedby', 'for', 'class']);
const OWN = /^(tk.+|ngh|jsaction|ng-.+|ngskiphydration|testgreeting|data-round|nonce)$/;
const INPUTS = new Set(
  'actions before after caption cancellabel center clearlabel closelabel cols confirmlabel count current danger defaultopen defaultselected defaultvalue delay delta dot editing empty end error footer format gap hidelabel hidelegend hint icon indeterminate kind label labels legend level lines locale look mark mode note page readonly removelabel reveal scale shape side square title tone trend waiting word'.split(
    ' ',
  ),
);
const LEFT = /^(name|src|value|min|max|step)$/;
const VOID = /^<(input|img|hr|br)\b/;

function tidyTag(tag: string): string {
  const [, open = '', rest = ''] = /^<([\w-]+)([^]*?)\/?>$/.exec(tag)!;
  const attributes = [...rest.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)].flatMap(([, name = '', value = '']) => {
    const key = name.toLowerCase();
    if (OWN.test(key) || INPUTS.has(key) || (/^(div|span)$/.test(open) && LEFT.test(key))) return [];
    if (key === 'style')
      return [
        `${key}="${value
          .replace(/\s*([:;])\s*/g, '$1')
          .split(';')
          .filter(Boolean)
          .sort()
          .join(';')}"`,
      ];
    return [`${key}="${SPACED.has(key) ? value.split(' ').sort().join(' ') : value}"`];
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
    .replaceAll('&nbsp;', ' ')
    .replace(/<[a-z][^>]*>/g, tidyTag)
    .replace(/(?:_R_\w*?_|\bng-tk-\d+)(?:-title)?(?=[" -])/g, known)
    .split(/(?=<)|(?<=>)/)
    .map((one) => one.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function without(all: string[], id: string): string[] {
  const from = all.findIndex((one) => one.startsWith('<') && one.includes(` id="${id}"`));
  expect(from, id).toBeGreaterThan(-1);
  let [to, depth] = [from, 0];
  do {
    const one = all[to++]!;
    if (one.startsWith('</')) depth--;
    else if (one.startsWith('<') && !VOID.test(one)) depth++;
  } while (depth);
  return [...all.slice(0, from), ...all.slice(to)];
}

describe('the markup of the server is the one of React', () => {
  let server: Awaited<ReturnType<typeof serve>>;
  beforeAll(async () => {
    server = await serve();
  }, 60000);

  const compare = async (react: unknown, file: string, story: string, extra: string[] = []) => {
    const { html, problems } = await server.render(file, story);
    expect(problems).toEqual([]);
    const own = /<test-app[^>]*>([^]*)<\/test-app>/
      .exec(html)![1]!
      .replaceAll('Angular', 'React')
      .replace(' value="cancel"', '');
    const wanted = (renderReact(react).body as string).replaceAll('<span hidden=""></span>', '');
    expect(extra.reduce(without, tidy(own))).toEqual(tidy(wanted));
  };

  test('the whole page', async () => {
    const { App: Page } = await inReact('../../react/test/app.tsx');
    await compare(createElement(Page), 'mirror', 'page');
  });

  test.each([
    ['board', 'wall'],
    ['sized', 'wall'],
    ['plain', 'wall'],
    ['awaited', 'wall'],
    ['themes', 'wall'],
    ['described', 'mirror'],
    ['press', 'mirror'],
    ['parts', 'mirror'],
  ])('scene %s', async (name, file) => {
    const { Scene } = await inReact('../../react/test/scenes.tsx');
    await compare(createElement(Scene, { name, strict: false }), file, name);
  });

  test('display components', async () => {
    const { DisplayScene } = await inReact('../../react/test/display.scenes.tsx');
    await compare(createElement(DisplayScene), 'display', 'display', ['score', 'news', 'spent', 'short', 'nothing']);
  });

  test('controls', async () => {
    const { Controls } = await inReact('../../react/test/controls.scenes.tsx');
    await compare(createElement(Controls), 'controls', 'controls');
  });

  test('overlays', async () => {
    const { scene } = await inReact('../../react/test/overlays.scenes.tsx');
    await compare(scene, 'overlays', 'overlays', ['held', 'bare']);
  });

  test('donut', async () => {
    const { DonutScene } = await inReact('../../react/test/donut.scene.tsx');
    await compare(createElement(DonutScene), 'mirror', 'donuts');
  });
});
