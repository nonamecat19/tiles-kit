import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readSheet } from './graph.mjs';
import { inspect } from './source.mjs';

const CLI = fileURLToPath(new URL('./changed.mjs', import.meta.url));
const PNPM = `#!/bin/sh
echo "$(basename "$PWD") $*" >> "$PNPM_LOG"
case "$(basename "$PWD") $*" in *"$PNPM_FAIL"*) exit 1;; esac
`;
const pack = (name, uses = {}, scripts = { 'test:dist': 'x' }) =>
  JSON.stringify({ name: `@tiles-kit/${name}`, scripts, dependencies: uses });

const FILES = {
  'README.md': 'hello',
  'package.json': '{}',
  'pnpm-lock.yaml': '',
  'scripts/tool.test.mjs': '',
  'packages/core/package.json': pack('core'),
  'packages/core/vite.config.ts': '',
  'packages/core/tsconfig.json': '{}',
  'packages/core/tsconfig.build.json': '{}',
  'packages/core/src/index.ts': `export { wall } from './wall';\nexport type { Size } from './size';\n`,
  'packages/core/src/wall.ts': 'export const wall = 1;',
  'packages/core/src/size.ts': 'export type Size = number;',
  'packages/core/src/used.ts': 'export const used = 1;',
  'packages/core/src/lost.ts': 'export const lost = 1;',
  'packages/core/test/wall.test.ts': `import { wall } from '../src/index';`,
  'packages/core/test/size.test.ts': `import { Size } from '../src/index';\nimport type { used } from '../src/used';`,
  'packages/core/test/saved.test.ts': 'const read = (name) => new URL(`./saved/${name}.json`, import.meta.url);',
  'packages/core/test/saved/one.json': '{}',
  'packages/core/test/dist.test.mjs': '',
  'packages/ui/package.json': pack('ui', { '@tiles-kit/core': 'workspace:*' }),
  'packages/ui/css/all.css': `@import './base.css';\n@import './menu.css';\n@import './tabs.css';\n@import './part.css';\n`,
  'packages/ui/css/base.css': `p { margin: 0 }`,
  'packages/ui/css/part.css': `[dir='rtl'] { [data-part='box'] { margin: 0 } }`,
  'packages/ui/css/menu.css': `[data-tk='menu'] { margin: 0 }`,
  'packages/ui/css/tabs.css': `[data-tk='tabs'] { margin: 0 }`,
  'packages/ui/src/index.ts': `export { menu } from './menu';\nexport { tabs } from './tabs';\n`,
  'packages/ui/src/menu.ts': `import { wall } from '@tiles-kit/core';\nexport const menu = wall;`,
  'packages/ui/src/tabs.ts': 'export const tabs = 1;',
  'packages/ui/test/helpers.ts': `const path = (p) => new URL(p, import.meta.url);
export const library = { entry: path('../src/index.ts'), name: 'UI' };
export const css = [path('../css/all.css'), (name) => path(\`../css/\${name}\`)];
export const bundle = (entry) => path(entry);`,
  'packages/ui/test/menu.test.ts': `import { css } from './helpers';\nrun('<i data-tk="menu">'); run('UI.menu()');`,
  'packages/ui/test/tabs.test.ts': `import { css } from './helpers';\nrun('<i data-tk="tabs"><b data-part="box">'); run('UI.tabs()');`,
  'packages/ui/test/any.test.ts': `import { css } from './helpers';\nrun(\`<i data-tk="\${kind}">\`); run(\`UI[\${kind}]()\`);`,
  'packages/ui/test/deep/scene.test.ts': `import { bundle } from '../helpers';\nbundle('./scene.client.tsx');`,
  'packages/ui/test/scene.client.tsx': `import './scene';`,
  'packages/ui/test/scene.tsx': '',
  'apps/docs/package.json': pack('docs', { '@tiles-kit/ui': 'workspace:*' }, {}),
  'apps/docs/stories/intro.mdx': 'hi',
  'apps/docs/src/page.ts': 'export const page = 1;',
  'apps/docs/src/page.test.ts': `import { page } from './page.ts';`,
  'apps/docs/test/stories.test.ts': '',
};

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'tiles-kit-changed-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const root = join(home, 'repo');
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
  delete env.NODE_TEST_CONTEXT;
  const log = join(home, 'log');
  Object.assign(env, { PATH: home + delimiter + env.PATH, PNPM_LOG: log, PNPM_FAIL: 'nothing fails' });
  writeFileSync(join(home, 'pnpm'), PNPM);
  chmodSync(join(home, 'pnpm'), 0o755);
  const write = (file, text) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  for (const [file, text] of Object.entries(FILES)) write(file, text);
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: root,
      env,
      stdio: 'pipe',
    });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'base');
  const run = (args, extra = {}) => {
    const result = spawnSync('node', [CLI, ...args], { cwd: root, env: { ...env, ...extra }, encoding: 'utf8' });
    return { ...result, log: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [] };
  };
  const chosen = (...args) => {
    const { status, stdout, stderr } = run(['test', '--list', ...args]);
    assert.equal(status, 0, stderr);
    return [...stdout.matchAll(/^ {2}(\S+) <- /gm)].map((match) => match[1].replace(/^(packages|apps)\//, ''));
  };
  return { root, write, git, run, chosen, remove: (file) => rmSync(join(root, file)) };
}

const SITE = 'docs/test/stories.test.ts';
const CORE = ['core/test/saved.test.ts', 'core/test/size.test.ts', 'core/test/wall.test.ts'];
const UI = ['ui/test/any.test.ts', 'ui/test/deep/scene.test.ts', 'ui/test/menu.test.ts', 'ui/test/tabs.test.ts'];

const EDITS = {
  'packages/core/src/wall.ts': ['core/test/wall.test.ts', 'ui/test/any.test.ts', 'ui/test/menu.test.ts', SITE],
  'packages/core/src/lost.ts': [...CORE, SITE],
  'packages/core/test/saved/one.json': ['core/test/saved.test.ts'],
  'packages/core/test/size.test.ts': ['core/test/size.test.ts'],
  'packages/core/test/dist.test.mjs': [],
  'packages/core/vite.config.ts': CORE,
  'packages/core/src/size.ts': [SITE],
  'packages/core/src/used.ts': [...CORE, SITE],
  'packages/core/tsconfig.build.json': [],
  'packages/core/tsconfig.json': ['docs/src/page.test.ts', ...CORE, ...UI, SITE],
  'packages/ui/src/menu.ts': ['ui/test/any.test.ts', 'ui/test/menu.test.ts', SITE],
  'packages/ui/css/tabs.css': ['ui/test/any.test.ts', 'ui/test/tabs.test.ts', SITE],
  'packages/ui/css/base.css': [...UI, SITE],
  'packages/ui/css/part.css': ['ui/test/tabs.test.ts', SITE],
  'packages/ui/src/index.ts': [...UI, SITE],
  'packages/ui/test/scene.tsx': ['ui/test/deep/scene.test.ts'],
  'apps/docs/stories/intro.mdx': [SITE],
  'apps/docs/src/page.ts': ['docs/src/page.test.ts', SITE],
  'package.json': ['scripts/tool.test.mjs'],
  'pnpm-lock.yaml': ['scripts/tool.test.mjs', 'docs/src/page.test.ts', ...CORE, ...UI, SITE],
  'scripts/tool.test.mjs': ['scripts/tool.test.mjs'],
  'README.md': [],
};

test('an edit chooses the tests that depend on the file', (t) => {
  const { write, chosen } = fixture(t);
  for (const [file, expected] of Object.entries(EDITS)) {
    write(file, `${FILES[file]}\n`);
    assert.deepEqual(chosen(), expected, file);
    write(file, FILES[file]);
  }
  assert.deepEqual(chosen(), []);
  write('package.json', '{ "scripts": { "a": "b" } }');
  assert.deepEqual(chosen(), ['scripts/tool.test.mjs']);
  write('package.json', '{ "devDependencies": { "a": "1" } }');
  assert.equal(chosen().length, 10);
  write('package.json', FILES['package.json']);
  const core = JSON.parse(FILES['packages/core/package.json']);
  write('packages/core/package.json', JSON.stringify({ ...core, description: 'a', scripts: { build: 'b' } }));
  assert.deepEqual(chosen(), []);
  write('packages/core/package.json', JSON.stringify({ ...core, type: 'module' }));
  assert.deepEqual(chosen(), ['docs/src/page.test.ts', ...CORE, ...UI, SITE]);
});

test('a source file that acts on load reaches every test that loads it', (t) => {
  const { write, git, chosen } = fixture(t);
  const tabs = 'packages/ui/src/tabs.ts';
  const narrow = ['ui/test/any.test.ts', 'ui/test/tabs.test.ts', SITE];
  for (const quiet of [
    'const a = [1].map((n) => n);',
    'const a = new WeakMap();',
    'const a = () => run();',
    'const f = (n) => () => run(n);\nconst a = f(1);',
  ]) {
    write(tabs, `${FILES[tabs]}\n${quiet}`);
    assert.deepEqual(chosen(), narrow, quiet);
  }
  for (const loud of [
    'if (a) a.on(() => 1);',
    'let a = 0; a++;',
    `import 'x';`,
    'const a = b();',
    'const f = () => run();\nf();',
    'const f = () => run();\nconst a = [1].map(f);',
    'const a = [1].map(run);',
    'const = 1;',
  ]) {
    write(tabs, `${FILES[tabs]}\n${loud}`);
    assert.deepEqual(chosen(), [...UI, SITE], loud);
  }
  write(tabs, `import { wall } from '@tiles-kit/core';\nwall();\n${FILES[tabs]}`);
  git('commit', '-qam', 'loud');
  write('packages/core/src/wall.ts', 'changed');
  assert.deepEqual(chosen(), ['core/test/wall.test.ts', ...UI, SITE]);
  git('checkout', '-q', '.');
  write(tabs, FILES[tabs]);
  assert.deepEqual(chosen(), [...UI, SITE]);
});

test('components of Vue and Svelte are followed like any other source', (t) => {
  const { write, git, chosen } = fixture(t);
  const box = `<script lang="ts">\n  import { wall } from '@tiles-kit/core';\n  wall();\n</script>\n<i data-tk="menu"></i>`;
  const plain = `<script setup>\nconst a = run();\n</script>\n<template><b data-tk="tabs" /></template>`;
  write('packages/kit/package.json', pack('kit', { '@tiles-kit/ui': 'workspace:*' }));
  write(
    'packages/kit/src/index.ts',
    `export { default as Box } from './box.svelte';\nexport { default as Row } from './row.vue';`,
  );
  write('packages/kit/src/box.svelte', box);
  write('packages/kit/src/row.vue', plain);
  write(
    'packages/kit/test/box.test.ts',
    `import { Box } from '../src/index';\nimport { css } from '../../ui/test/helpers';`,
  );
  write('packages/kit/test/row.test.ts', `import { bundle } from '../../ui/test/helpers';\nbundle('./row.client.ts');`);
  write('packages/kit/test/row.client.ts', `import App from './app.vue';`);
  write('packages/kit/test/app.vue', `<script setup>\nimport { Row } from '../src/index';\n</script>`);
  git('add', '-A');
  git('commit', '-qm', 'kit');
  const [boxTest, rowTest] = ['kit/test/box.test.ts', 'kit/test/row.test.ts'];
  const kit = () => chosen().filter((file) => file.startsWith('kit/'));
  for (const [file, text, expected] of [
    ['packages/kit/src/box.svelte', `${box}\n`, [boxTest]],
    ['packages/kit/src/row.vue', `${plain}\n`, [rowTest]],
    ['packages/kit/src/box.svelte', `<script module>\nrun();\n</script>\n${box}`, [boxTest, rowTest]],
    ['packages/kit/src/row.vue', `<script>\nrun();\n</script>\n${plain}`, [boxTest, rowTest]],
    ['packages/kit/test/app.vue', '', [rowTest]],
    ['packages/core/src/wall.ts', 'export const wall = 2;', [boxTest]],
    ['packages/ui/css/menu.css', `[data-tk='menu'] { margin: 1px }`, [boxTest]],
  ]) {
    write(file, text);
    assert.deepEqual(kit(), expected, file);
    git('checkout', '-q', '.');
  }
});

test('files taken from a package that is not a dependency count', (t) => {
  const { write, git, chosen, remove } = fixture(t);
  write('packages/kit/package.json', pack('kit'));
  write('packages/kit/test/parity.test.ts', `const other = import(path('../../ui/src/tabs.ts'));`);
  write('packages/kit/test/named.test.ts', 'const load = (name) => import(path(`../../ui/src/${name}.ts`));');
  write('packages/kit/test/own.test.ts', '');
  git('add', '-A');
  git('commit', '-qm', 'kit');
  const [named, parity] = ['named', 'parity'].map((name) => `kit/test/${name}.test.ts`);
  for (const [file, expected] of [
    ['packages/ui/src/tabs.ts', [named, parity]],
    ['packages/ui/src/menu.ts', [named]],
    ['packages/ui/tsconfig.json', [named, parity]],
    ['packages/ui/package.json', [named, parity]],
    ['packages/core/tsconfig.json', [named]],
  ]) {
    write(file, file.endsWith('package.json') ? pack('ui', { '@tiles-kit/core': 'workspace:*', other: '1' }) : '{ }');
    assert.deepEqual(
      chosen().filter((one) => one.startsWith('kit/')),
      expected,
      file,
    );
    git('checkout', '-q', '.');
    if (file === 'packages/ui/tsconfig.json') remove(file);
  }
});

test('declaring a component is not an act on load', () => {
  const effects = (text) => inspect('a.ts', text).effects;
  for (const quiet of [
    `@Component({ selector: 'a' }) class A { n = input(1); static ok = 1; }`,
    `const KEY = new InjectionToken('a', { factory: () => run() });`,
    `const Box = defineComponent({ props: { a: text() }, setup: () => run() });`,
    `const KEY = Symbol('a');`,
  ])
    assert.equal(effects(quiet), false, quiet);
  for (const loud of [
    `@custom class A {}`,
    `class A { static n = run(); }`,
    `class A { static { run(); } }`,
    `class A { @custom n = 1; }`,
    `class A { [run()] = 1; }`,
  ])
    assert.equal(effects(loud), true, loud);
});

test('root files run everything only when tests can read them', (t) => {
  const { write, run, chosen, remove } = fixture(t);
  for (const file of ['notes.txt', 'a.png', 'prettier.config.mjs']) {
    write(file, 'x');
    assert.deepEqual(chosen(), [], file);
    assert.match(run(['test', '--list']).stdout, /No test depends on/);
    remove(file);
  }
  for (const file of ['.npmrc', 'tsconfig.base.json', 'pnpm-workspace.yaml', 'vitest.config.ts']) {
    write(file, 'x');
    assert.equal(chosen().length, 10, file);
    remove(file);
  }
});

test('staged, new, renamed and deleted files count', (t) => {
  const { root, write, git, chosen, remove } = fixture(t);
  write('packages/core/test/new.test.ts', '');
  assert.deepEqual(chosen(), ['core/test/new.test.ts']);
  git('add', '-A');
  assert.deepEqual(chosen(), ['core/test/new.test.ts']);
  git('commit', '-qm', 'new');
  remove('packages/core/test/new.test.ts');
  assert.deepEqual(chosen(), []);
  git('commit', '-qam', 'gone');
  remove('packages/ui/src/tabs.ts');
  assert.deepEqual(chosen(), [...UI, SITE]);
  git('checkout', '-q', '.');
  write('packages/ui/css/menu.css', '');
  assert.deepEqual(chosen(), ['ui/test/any.test.ts', 'ui/test/menu.test.ts', SITE]);
  write('packages/ui/css/menu.css', `[data-tk='menu'] { margin: 0`);
  assert.deepEqual(chosen(), [...UI, SITE]);
  remove('packages/ui/css/menu.css');
  assert.deepEqual(chosen(), [...UI, SITE]);
  git('checkout', '-q', '.');
  renameSync(join(root, 'packages/core/test/saved/one.json'), join(root, 'packages/core/test/saved/two.json'));
  git('add', '-A');
  assert.deepEqual(chosen(), ['core/test/saved.test.ts']);
});

test('--since compares with the merge base', (t) => {
  const { write, git, chosen, run } = fixture(t);
  git('checkout', '-qb', 'work');
  write('packages/ui/test/scene.tsx', 'changed');
  git('commit', '-qam', 'work');
  git('checkout', '-q', 'main');
  write('packages/core/test/size.test.ts', 'changed');
  git('commit', '-qam', 'main moved');
  git('checkout', '-q', 'work');
  assert.deepEqual(chosen(), []);
  assert.deepEqual(chosen('--since', 'main'), ['ui/test/deep/scene.test.ts']);
  for (const args of [['--since', 'nowhere'], ['--since'], ['--since='], ['--wrong'], ['extra']]) {
    const { status, stderr } = run(['test', ...args]);
    assert.equal(status, 1, args.join(' '));
    assert.notEqual(stderr, '');
  }
  const { status, stderr } = run(['test'], { GIT_DIR: '/nowhere' });
  assert.equal(status, 1);
  assert.match(stderr, /git rev-parse failed/);
});

test('a script that writes dist runs the dist tests', (t) => {
  const { write, run } = fixture(t);
  write('scripts/adapter-css.mjs', '');
  const { log } = run(['check']);
  assert.deepEqual(log.slice(-2), ['core test:dist', 'ui test:dist']);
});

test('the chosen files run by package, and a failure does not stop the others', (t) => {
  const { write, run } = fixture(t);
  assert.match(run(['test']).stdout, /Nothing changed/);
  write('packages/core/test/size.test.ts', 'changed');
  write('packages/ui/test/scene.tsx', 'changed');
  const { status, log, stderr } = run(['test'], { PNPM_FAIL: 'core exec' });
  assert.equal(status, 1);
  assert.match(stderr, /Failed:\n {2}packages\/core/);
  assert.deepEqual(log, ['core exec vitest run test/size.test.ts', 'ui exec vitest run test/deep/scene.test.ts']);
  assert.equal(run(['test']).status, 0);
});

test('format takes the changed files that still exist', (t) => {
  const { write, run, remove } = fixture(t);
  assert.deepEqual([run(['format']).status, run(['format']).log], [0, []]);
  write('new file.md', 'x');
  remove('README.md');
  assert.equal(run(['format:check', '--list']).stdout, './new file.md\n');
  assert.deepEqual(run(['format:check']).log, ['repo exec prettier --check --ignore-unknown ./new file.md']);
  write('.prettierignore', 'x');
  assert.equal(run(['format']).log.at(-1), 'repo exec prettier --write --ignore-unknown .');
  assert.equal(run(['format'], { PNPM_FAIL: 'prettier' }).status, 1);
});

test('a new Prettier or a new config puts every file in scope', (t) => {
  const { write, run, git, remove } = fixture(t);
  const listed = () => run(['format:check', '--list']).stdout;
  const all = /every file is in scope\.\n\.\n$/;
  write('prettier.config.mjs', 'x');
  assert.match(listed(), all);
  remove('prettier.config.mjs');
  write('package.json', '{ "devDependencies": { "prettier": "1.0.0", "vite": "1" } }');
  assert.match(listed(), all);
  write('pnpm-lock.yaml', 'prettier@1.0.0:');
  git('commit', '-qam', 'versions');
  write('package.json', '{ "devDependencies": { "prettier": "1.0.0", "vite": "2" } }');
  assert.equal(listed(), './package.json\n');
  write('pnpm-lock.yaml', 'prettier@1.0.1:');
  assert.match(listed(), all);
  git('commit', '-qam', 'more versions');
  for (const plugin of ['prettier-plugin-svelte', '@prettier/plugin-xml', '@team/prettier-plugin-sort']) {
    const versions = (one, two, at) =>
      `{ "devDependencies": { "prettier": "1.0.0", "vite": "${one}", "${plugin}": "${two}", "a": "${at}" } }`;
    write('package.json', versions(2, 1, 1));
    write('pnpm-lock.yaml', `prettier@1.0.1:\n'${plugin}@1.0.0(prettier@1.0.1)(vite@1.0.0)':`);
    git('commit', '-qam', plugin);
    write('package.json', versions(3, 1, 2));
    write('pnpm-lock.yaml', `prettier@1.0.1:\n'${plugin}@1.0.0(prettier@1.0.1)(vite@2.0.0)':`);
    assert.equal(listed(), './package.json\n./pnpm-lock.yaml\n');
    write('package.json', versions(3, 2, 2));
    assert.match(listed(), all);
    git('checkout', '-q', 'package.json');
    write('pnpm-lock.yaml', `prettier@1.0.1:\n'${plugin}@1.1.0(prettier@1.0.1)(vite@2.0.0)':`);
    assert.match(listed(), all);
    git('checkout', '-q', 'pnpm-lock.yaml');
  }
});

test('a long list of files is formatted in parts, and every part runs', (t) => {
  const { write, run } = fixture(t);
  const count = 1500;
  for (let i = 0; i < count; i++) write(`many/${'x'.repeat(200)}${i}.md`, '');
  const { status, log } = run(['format:check'], { PNPM_FAIL: `${'x'.repeat(200)}0.md` });
  assert.equal(status, 1);
  assert.equal(log.length, 2);
  assert.equal(log.join(' ').match(/\.md/g).length, count);
});

test('check keeps the types and the build whole and runs the affected dist tests', (t) => {
  const { write, run } = fixture(t);
  write('packages/ui/src/tabs.ts', 'changed');
  const { status, log } = run(['check']);
  assert.equal(status, 0);
  assert.deepEqual(log, [
    'repo exec prettier --check --ignore-unknown ./packages/ui/src/tabs.ts',
    'repo typecheck',
    'ui exec vitest run test/any.test.ts test/tabs.test.ts',
    'docs build',
    'repo build',
    'ui test:dist',
  ]);
  const failed = run(['check'], { PNPM_FAIL: 'typecheck' });
  assert.deepEqual([failed.status, failed.log.length], [1, log.length + 2]);
});

test('a sheet names the components its rules need', () => {
  const names = (css) => {
    const found = readSheet(`${css} { margin: 0 }`).names;
    return found && [...found];
  };
  assert.deepEqual(names(`[data-tk='a'] > [data-tk='b'], :is([data-tk='c'], [data-tk='d']) p`), [
    'tk=a',
    'tk=c',
    'tk=d',
  ]);
  assert.deepEqual(names(`:is([data-tk='a'], [data-part='box'])`), ['tk=a', 'part=box']);
  assert.equal(names(`:is([data-tk='a'], p)`), null);
  assert.equal(names(`input:not(:has([data-tk='a']))`), null);
  assert.deepEqual(readSheet(`@media print { [data-tk='a'] { p { margin: 0 } } }`).names, new Set(['tk=a']));
  assert.deepEqual(readSheet(`[dir='rtl'] { [data-tk='a'] { margin: 0 } }`).names, new Set(['tk=a']));
  assert.equal(readSheet(`[dir='rtl'] { [data-tk='a'] { margin: 0 } color: red }`).names, null);
  assert.equal(readSheet(`[dir='rtl'] { p { margin: 0 } }`).names, null);
  for (const broken of [
    'p',
    '}',
    '/* a',
    `[data-tk='a'] {`,
    `[data-tk='a'] { margin: calc(1px }`,
    `[data-tk='a'] { content: ' }`,
  ])
    assert.equal(readSheet(`[data-tk='a'] { margin: 0 } ${broken}`).names, null, broken);
  assert.deepEqual(readSheet(`[data-tk='a'] { content: '}' } /* { */`).names, new Set(['tk=a']));
});
