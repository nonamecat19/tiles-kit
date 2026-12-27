import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const run = promisify(execFile);
const app = mkdtempSync(join(tmpdir(), 'tiles-kit-'));
const modules = join(app, 'node_modules');
const kit = join(modules, 'tiles-kit');
const CONSUMERS = {
  angular: 'packages/angular/node_modules/.bin/ngc',
  components: 'node_modules/.bin/tsc',
  core: 'node_modules/.bin/tsc',
  native: 'node_modules/.bin/tsc',
  react: 'node_modules/.bin/tsc',
  svelte: 'packages/svelte/node_modules/.bin/svelte-check',
  themes: 'node_modules/.bin/tsc',
  vue: 'node_modules/.bin/tsc',
};
const IN_NODE = [
  'components',
  'core',
  'core/engine',
  'native',
  'native/worklet',
  'react',
  'themes',
  'themes/dom',
  'vue',
];
const RELATIVE = /(?:\bfrom\s*|\bimport\s*\(?\s*)(["'])(\.{1,2}\/[^"']+)\1/g;
const read = (path) => readFileSync(join(kit, path), 'utf8');

function link(from) {
  for (const name of readdirSync(from)) {
    if (name.startsWith('.') || name === '@tiles-kit') continue;
    if (name.startsWith('@')) {
      mkdirSync(join(modules, name), { recursive: true });
      for (const inner of readdirSync(join(from, name)))
        if (!existsSync(join(modules, name, inner))) symlinkSync(join(from, name, inner), join(modules, name, inner));
    } else if (!existsSync(join(modules, name))) symlinkSync(join(from, name), join(modules, name));
  }
}

before(() => {
  mkdirSync(kit, { recursive: true });
  const packed = execFileSync('npm', ['pack', '--json', '--pack-destination', app], {
    cwd: join(root, 'dist/tiles-kit'),
    encoding: 'utf8',
  });
  const [{ filename }] = Object.values(JSON.parse(packed));
  execFileSync('tar', ['-xzf', join(app, filename), '-C', kit, '--strip-components=1']);
  for (const part of readdirSync(join(root, 'packages'))) {
    const own = join(root, 'packages', part, 'node_modules');
    if (existsSync(own)) link(own);
  }
  for (const part of Object.keys(CONSUMERS)) {
    const to = join(app, part);
    cpSync(join(root, 'packages', part, 'test/consumer'), to, { recursive: true });
    for (const file of globSync('**/*.*', { cwd: to })) {
      const text = readFileSync(join(to, file), 'utf8');
      writeFileSync(
        join(to, file),
        text.replaceAll('@tiles-kit/', 'tiles-kit/').replace('../../../../tsconfig.base.json', '../tsconfig.base.json'),
      );
    }
  }
  cpSync(join(root, 'tsconfig.base.json'), join(app, 'tsconfig.base.json'));
  writeFileSync(join(app, 'package.json'), '{ "type": "module" }');
});

after(() => rmSync(app, { recursive: true, force: true }));

test('the manifest can be published and has the license and the readme', () => {
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.name, 'tiles-kit');
  assert.equal(manifest.license, 'MIT');
  assert.equal(manifest.private, undefined);
  assert.equal(manifest.dependencies, undefined);
  assert.deepEqual(Object.keys(manifest.peerDependencies), Object.keys(manifest.peerDependenciesMeta));
  assert.ok(existsSync(join(kit, 'LICENSE')) && existsSync(join(kit, 'README.md')));
});

test('every export is a file, and the shared part is hidden', () => {
  const { exports } = JSON.parse(read('package.json'));
  for (const [path, entry] of Object.entries(exports))
    for (const target of typeof entry === 'string' ? [entry] : Object.values(entry))
      assert.ok(globSync(target, { cwd: kit }).length, `${path}: ${target}`);
  assert.ok(!Object.keys(exports).some((path) => path.includes('binding')));
});

test('no file names a package of the workspace, and every relative import is a file', () => {
  for (const file of globSync('**/*.{js,ts,svelte,css,json}', { cwd: kit })) {
    const text = read(file);
    assert.doesNotMatch(text, /@tiles-kit\/|workspace:/, file);
    if (!/\.(js|ts|svelte)$/.test(file)) continue;
    for (const [, , path] of text.matchAll(RELATIVE)) {
      const target = join(kit, dirname(file), path);
      const declared = [
        target.replace(/\.js$/, '.d.ts'),
        target.replace(/\.svelte$/, '.d.svelte.ts'),
        `${target}.d.ts`,
      ];
      const found = file.endsWith('.ts')
        ? declared.some((one) => one !== target && existsSync(one))
        : existsSync(target);
      assert.ok(found, `${file}: ${path}`);
    }
  }
});

test('the entries import without window', async () => {
  const { resolve } = createRequire(join(app, 'index.js'));
  assert.equal(typeof globalThis.window, 'undefined');
  for (const entry of IN_NODE)
    assert.ok(Object.keys(await import(pathToFileURL(resolve(`tiles-kit/${entry}`)).href)).length, entry);
});

test('a Svelte app is bundled from the package', async () => {
  const at = createRequire(join(root, 'packages/svelte/package.json'));
  const { svelte } = await import(pathToFileURL(at.resolve('@sveltejs/vite-plugin-svelte')).href);
  const { build } = await import('vite');
  const out = await build({
    root: app,
    configFile: false,
    logLevel: 'silent',
    plugins: [svelte({ configFile: false })],
    build: { write: false, lib: { entry: join(app, 'svelte/App.svelte'), formats: ['es'], fileName: 'app' } },
  });
  assert.ok([out].flat()[0].output[0].code.length > 1000);
});

describe('the types work with either module resolution', { concurrency: 4 }, () => {
  for (const [part, bin] of Object.entries(CONSUMERS)) {
    const configs = part === 'native' ? ['', '.node', '.components', '.components.node'] : ['', '.node'];
    for (const config of configs.map((name) => `tsconfig${name}.json`))
      test(`${part} ${config}`, async () => {
        const args = part === 'svelte' ? ['--tsconfig', config] : ['-p', config, '--noEmit'];
        await run(join(root, bin), args, { cwd: join(app, part) }).catch((error) => {
          throw new Error(`${error.stdout}${error.stderr}`.slice(0, 3000));
        });
      });
  }
});
