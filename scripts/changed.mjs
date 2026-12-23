import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { SITE, affected } from './affected.mjs';

const BATCH = 2 ** 18;
const COMPARED = /\.css$|\/src\/.*\.([cm]?[jt]sx?|vue|svelte)$|(^|\/)package\.json$|^pnpm-lock\.yaml$/;
const PRETTIER = /^(@prettier\/|(@[^/]+\/)?prettier(-plugin-|$))/;
const LOCKED_PRETTIER = /(@prettier\/[\w.-]+|(@[\w.-]+\/)?\bprettier(-plugin-[\w.-]+)?)@\d[^:\s()']*/g;

const paths = (output) => output.split('\0').filter(Boolean);

function git(cwd, ...args) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 2 ** 28, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    throw new Error(`git ${args[0]} failed: ${error.stderr?.trim() || error.message}`, { cause: error });
  }
}

function baseOf(root, since) {
  if (since === undefined) return git(root, 'rev-parse', '--verify', 'HEAD^{commit}').trim();
  if (!since) throw new Error('--since needs a branch, a tag or a commit');
  const commit = git(root, 'rev-parse', '--verify', '--end-of-options', `${since}^{commit}`).trim();
  return git(root, 'merge-base', commit, 'HEAD').trim();
}

function collect(since) {
  const root = git(process.cwd(), 'rev-parse', '--show-toplevel').replace(/\n$/, '');
  const base = baseOf(root, since);
  const diff = (...args) =>
    paths(git(root, 'diff', '--name-only', '--no-renames', '--no-ext-diff', '-z', ...args, base, '--'));
  const fresh = paths(git(root, 'ls-files', '--others', '--exclude-standard', '-z'));
  const listed = paths(git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z'));
  const changes = [...new Set([...diff(), ...fresh])].sort();
  const present = listed.filter((file) => existsSync(join(root, file)));
  const compared = diff('--diff-filter=a').filter((file) => COMPARED.test(file));
  const before = new Map(compared.map((file) => [file, git(root, 'show', `${base}:${file}`)]));
  return { root, changes, before, files: [...new Set([...present, ...changes])].sort() };
}

function run(cwd, command, ...args) {
  const { status, signal, error } = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (error) throw error;
  if (signal) throw new Error(`${command} ${args[0]} was stopped by ${signal}`);
  return status === 0;
}

const because = (reasons) => {
  const [first, ...more] = reasons;
  return `<- ${first}${more.length ? ` (+${more.length})` : ''}`;
};

function test(state, { list }) {
  const { root, changes, files } = state;
  if (!changes.length) return say('Nothing changed, no tests to run.');
  const { suites, tests, site, scripts, idle } = affected(state);
  const jobs = [];
  if (scripts.size) {
    const own = files.filter((file) => /^scripts\/.*\.test\.mjs$/.test(file) && existsSync(join(root, file)));
    if (own.length)
      jobs.push({
        title: 'scripts',
        lines: own.map((file) => `${file} ${because(scripts)}`),
        start: () => run(root, 'node', '--test', ...own),
      });
  }
  for (const [dir, all] of suites) {
    const chosen = all.filter((file) => tests.has(file));
    if (!chosen.length) continue;
    const names = chosen.length === all.length ? [] : chosen.map((file) => file.slice(dir.length + 1));
    jobs.push({
      title: `${dir}: ${chosen.length} of ${all.length} test files`,
      lines: chosen.map((file) => `${file} ${because(tests.get(file))}`),
      start: () => run(join(root, dir), 'pnpm', 'exec', 'vitest', 'run', ...names),
    });
  }
  if (site.size) {
    const docs = join(root, 'apps/docs');
    jobs.push({
      title: 'docs site',
      lines: [`${SITE} ${because(site)}`],
      start: () => run(docs, 'pnpm', 'build') && run(docs, 'node', 'test/stories.test.ts'),
    });
  }
  if (list && idle.length) console.log(`No test depends on:\n${idle.map((file) => `  ${file}\n`).join('')}`);
  if (!jobs.length) return say('No test is affected by the changes.');
  if (list) {
    for (const { title, lines } of jobs) console.log(`${title}\n${lines.map((line) => `  ${line}\n`).join('')}`);
    return true;
  }
  return runAll(jobs);
}

function dist(state) {
  const { dist: chosen } = affected(state);
  if (!chosen.size) return say('No dist test is affected by the changes.');
  return runAll(
    [...chosen].map(([dir, reasons]) => ({
      title: `${dir}: dist ${because(reasons)}`,
      start: () => run(join(state.root, dir), 'pnpm', 'test:dist'),
    })),
  );
}

function runAll(jobs) {
  const failed = jobs.filter(({ title, start }) => {
    console.log(`\n${title}`);
    return !start();
  });
  if (failed.length) console.error(`\nFailed:\n${failed.map(({ title }) => `  ${title}\n`).join('')}`);
  return !failed.length;
}

function prettierOf(file, text) {
  if (file === 'pnpm-lock.yaml') return [...new Set(text.match(LOCKED_PRETTIER))].join();
  try {
    const { prettier, dependencies, devDependencies } = JSON.parse(text);
    const used = Object.entries({ ...dependencies, ...devDependencies }).filter(([name]) => PRETTIER.test(name));
    return JSON.stringify([prettier, used.sort()]);
  } catch {
    return text;
  }
}

function batches(files) {
  const all = [[]];
  let size = 0;
  for (const file of files) {
    size += Buffer.byteLength(file) + 1;
    if (size > BATCH) {
      all.push([]);
      size = Buffer.byteLength(file) + 1;
    }
    all.at(-1).push(file);
  }
  return all;
}

function format({ root, changes, before }, { list }, flag) {
  const present = changes.filter((file) => lstatSync(join(root, file), { throwIfNoEntry: false })?.isFile());
  const rules = changes.find((file) => {
    if (/(^|\/)(\.prettier(rc|ignore)|prettier\.config\.|\.editorconfig$)/.test(file)) return true;
    if (!/(^|\/)package\.json$|^pnpm-lock\.yaml$/.test(file) || !before.has(file) || !present.includes(file))
      return false;
    return prettierOf(file, before.get(file)) !== prettierOf(file, readFileSync(join(root, file), 'utf8'));
  });
  if (!present.length && !rules) return say('No changed files to format.');
  const chosen = rules ? ['.'] : present.map((file) => `./${file}`);
  if (rules) console.log(`${rules} changed, so every file is in scope.`);
  if (list) return say(chosen.join('\n'));
  const results = batches(chosen).map((some) =>
    run(root, 'pnpm', 'exec', 'prettier', flag, '--ignore-unknown', ...some),
  );
  return results.every(Boolean);
}

function say(text) {
  console.log(text);
  return true;
}

const COMMANDS = {
  test,
  format: (state, options) => format(state, options, '--write'),
  'format:check': (state, options) => format(state, options, '--check'),
  check: (state, { list }) => {
    if (list) throw new Error('--list works with test, format and format:check');
    return (
      format(state, {}, '--check') &&
      run(state.root, 'pnpm', 'typecheck') &&
      test(state, {}) &&
      run(state.root, 'pnpm', 'build') &&
      dist(state)
    );
  },
};

try {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2).filter((arg) => arg !== '--'),
    options: { since: { type: 'string' }, list: { type: 'boolean' } },
    allowPositionals: true,
  });
  const [name, ...extra] = positionals;
  if (!Object.hasOwn(COMMANDS, name ?? '') || extra.length)
    throw new Error(`usage: changed.mjs ${Object.keys(COMMANDS).join('|')} [--since <ref>] [--list]`);
  process.exitCode = COMMANDS[name](collect(values.since), values) ? 0 : 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
