import { cpSync, globSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';

const [root, out] = [resolve(process.argv[2] ?? '.'), resolve(process.argv[3] ?? 'dist/tiles-kit')];
const HIDDEN = ['binding'];
const IMPORT = /(["'])@tiles-kit\/([\w-]+)((?:\/[\w.-]+)*)\1/g;
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

const main = json('package.json');
const parts = readdirSync(join(root, 'packages')).sort();
const packages = new Map(parts.map((part) => [part, json(`packages/${part}/package.json`)]));

const move = (part, target) => target.replace(/^\.\/dist\//, `./${part}/`);
const moved = (part, target) =>
  typeof target === 'string'
    ? move(part, target)
    : Object.fromEntries(Object.entries(target).map(([key, path]) => [key, move(part, path)]));

const targetOf = (part, path, types) => {
  const entry = packages.get(part)?.exports[`.${path}`];
  if (!entry) throw new Error(`nothing is exported as @tiles-kit/${part}${path}`);
  const { types: declared, default: code } = typeof entry === 'string' ? { default: entry } : entry;
  return move(part, types && declared ? declared.replace(/\.d\.ts$/, '.js') : code);
};

const relative = (file, target) => {
  const path = posix.relative(posix.dirname(file), posix.normalize(target));
  return path.startsWith('.') ? path : `./${path}`;
};

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const part of parts) cpSync(join(root, 'packages', part, 'dist'), join(out, part), { recursive: true });

for (const file of globSync('**/*.{js,ts,svelte}', { cwd: out })) {
  const types = file.endsWith('.ts');
  const text = readFileSync(join(out, file), 'utf8');
  const next = text
    .replace(IMPORT, (_, quote, part, path) => `${quote}${relative(file, targetOf(part, path, types))}${quote}`)
    .replaceAll('@tiles-kit/', `${main.name}/`);
  if (next !== text) writeFileSync(join(out, file), next);
}

const exported = {};
const peers = {};
for (const [part, { exports, peerDependencies = {} }] of packages) {
  for (const [name, range] of Object.entries(peerDependencies)) {
    if (peers[name] && peers[name] !== range) throw new Error(`${part} wants ${name} ${range}, not ${peers[name]}`);
    peers[name] = range;
  }
  if (HIDDEN.includes(part)) continue;
  for (const [path, target] of Object.entries(exports)) exported[`./${part}${path.slice(1)}`] = moved(part, target);
}

const { name, version, description, keywords, license, repository, homepage, bugs } = main;
const manifest = {
  name,
  version,
  description,
  keywords,
  license,
  repository,
  homepage,
  bugs,
  type: 'module',
  sideEffects: ['**/*.css'],
  exports: { ...exported, './package.json': './package.json' },
  peerDependencies: peers,
  peerDependenciesMeta: Object.fromEntries(Object.keys(peers).map((peer) => [peer, { optional: true }])),
};
writeFileSync(join(out, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
for (const file of ['README.md', 'LICENSE'])
  if (statSync(join(root, file), { throwIfNoEntry: false })) cpSync(join(root, file), join(out, file));
