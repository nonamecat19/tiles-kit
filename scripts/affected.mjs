import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createGraph } from './graph.mjs';

export const SITE = 'apps/docs/test/stories.test.ts';
const TEST = /\.test\.tsx?$/;
const RUNNER = /^vite(st)?\.config\.[cm]?[jt]s$/;
const QUIET = /\.md$|^LICENSE|^\.(git|prettier|editorconfig)/;
const SHARED =
  /^(package\.json|pnpm-.*\.yaml|\.pnpmfile\.c?js|\.npmrc|\.env.*|tsconfig.*\.json|(?!prettier\.|lint-staged\.).*\.(config|workspace)\..+)$/;
const FOR_DIST = /^scripts\/(types|adapter-css)\.mjs$/;
const FOR_BUILD = /^tsconfig\..+\.json$/;
const BUILT = /^test\/(dist\.test\.mjs$|consumer\/)/;

function withoutNotes(text) {
  const { scripts, description, 'lint-staged': staged, ...rest } = JSON.parse(text);
  return JSON.stringify(rest);
}

function readPackages(root, files) {
  const packages = new Map();
  for (const file of files) {
    const dir = /^((?:packages|apps)\/[^/]+)\/package\.json$/.exec(file)?.[1];
    if (!dir || !existsSync(join(root, file))) continue;
    const { name, scripts = {}, dependencies, devDependencies } = JSON.parse(readFileSync(join(root, file), 'utf8'));
    packages.set(dir, { name, scripts, uses: Object.keys({ ...dependencies, ...devDependencies }), needs: new Set() });
  }
  const byName = new Map([...packages].map(([dir, { name }]) => [name, dir]));
  for (const [start, { needs }] of packages) {
    const queue = [start];
    for (const dir of queue)
      for (const name of packages.get(dir).uses) {
        const next = byName.get(name);
        if (!next || queue.includes(next)) continue;
        needs.add(next);
        queue.push(next);
      }
  }
  return packages;
}

export function affected({ root, files, changes, before = new Map() }) {
  const packages = readPackages(root, files);
  const { reach, isErased } = createGraph({ root, files, packages, before });
  const tests = new Map();
  const dist = new Map();
  const site = new Set();
  const scripts = new Set();
  const placed = new Set();
  const guests = new Map([...packages.keys()].map((dir) => [dir, new Set()]));
  const add = (map, key, reason) => map.set(key, (map.get(key) ?? new Set()).add(reason));

  const dirs = [...packages.keys()];
  const suites = new Map(
    dirs.map((dir) => [
      dir,
      files.filter(
        (file) => file.startsWith(`${dir}/`) && TEST.test(file) && file !== SITE && existsSync(join(root, file)),
      ),
    ]),
  );
  const whole = (dir, reason) => suites.get(dir).forEach((test) => add(tests, test, reason));
  const docs = dirs.find((dir) => SITE.startsWith(`${dir}/`));
  const visit = (dir, change) => dir === docs && existsSync(join(root, SITE)) && site.add(change);
  const users = (dir) => dirs.filter((one) => one === dir || packages.get(one).needs.has(dir));
  const built = (list, change) =>
    list.filter((dir) => packages.get(dir).scripts['test:dist']).forEach((dir) => add(dist, dir, change));

  for (const dir of dirs) {
    const configs = files.filter((file) => file.startsWith(`${dir}/`) && RUNNER.test(file.slice(dir.length + 1)));
    const setup = new Set(configs.flatMap((config) => [...reach(config)]));
    for (const change of changes.filter((one) => setup.has(one))) {
      placed.add(change);
      whole(dir, change);
    }
    for (const test of suites.get(dir)) {
      const seen = reach(test);
      for (const file of seen) if (!file.startsWith(`${dir}/`)) guests.get(file.split('/', 2).join('/'))?.add(test);
      for (const change of changes.filter((one) => seen.has(one))) {
        placed.add(change);
        add(tests, test, change);
      }
    }
  }

  const everywhere = (change) => {
    placed.add(change);
    dirs.forEach((dir) => (whole(dir, change), visit(dir, change)));
    built(dirs, change);
    scripts.add(change);
  };

  const onlyNotes = (change) => {
    const path = join(root, change);
    if (!change.endsWith('package.json') || !before.has(change) || !existsSync(path)) return false;
    return withoutNotes(before.get(change)) === withoutNotes(readFileSync(path, 'utf8'));
  };

  for (const change of changes) {
    if (change.startsWith('scripts/') || (change === 'package.json' && onlyNotes(change))) {
      placed.add(change);
      scripts.add(change);
      if (FOR_DIST.test(change)) built(dirs, change);
      continue;
    }
    const dir = dirs.find((one) => change.startsWith(`${one}/`));
    if (!dir) {
      const inside = change.includes('/');
      if (inside ? /^(packages|apps)\//.test(change) : SHARED.test(change)) everywhere(change);
      continue;
    }
    const path = change.slice(dir.length + 1);
    if (QUIET.test(path)) continue;
    const top = !path.includes('/');
    const isTest = path.startsWith('test/') || TEST.test(path);
    if (FOR_BUILD.test(path) || (path === 'package.json' && onlyNotes(change))) {
      if (path === 'package.json') visit(dir, change);
      if (site.has(change)) placed.add(change);
      built(users(dir), change);
      continue;
    }
    if (BUILT.test(path)) {
      placed.add(change);
      built([dir], change);
      continue;
    }
    if (change === SITE || !(isTest || RUNNER.test(path))) {
      const list = path.startsWith('scripts/') ? [] : users(dir);
      list.forEach((one) => visit(one, change));
      if (site.has(change) && dir === docs) placed.add(change);
    }
    if (!isTest) built(users(dir), change);
    if (path.startsWith('scripts/')) placed.add(change);
    if (isErased(change)) {
      if (site.has(change)) placed.add(change);
      continue;
    }
    if (top && !RUNNER.test(path)) {
      users(dir).forEach((one) => whole(one, change));
      guests.get(dir).forEach((test) => add(tests, test, change));
    }
    if (top) placed.add(change);
    if (!placed.has(change) && !TEST.test(path) && !/\.test-d\.tsx?$/.test(path)) {
      placed.add(change);
      whole(dir, change);
    }
  }

  return { suites, tests, dist, site, scripts, idle: changes.filter((change) => !placed.has(change)) };
}
