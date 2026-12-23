import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { inspect } from './source.mjs';

const FROM = /\b(?:import|export)\s+(type\s+(?!from\b|,))?([^'";()=]*?)\s*from\s*(['"])([^'"\n]+)\3;?/g;
const BARE = /\bimport\s*\(?\s*(['"])([^'"\n]+)\1/g;
const ALIAS = /\breplacement:\s*\w+\(\s*'[^']*'/g;
const GLOBAL = /\bentry:[\w\s.(]*'(\.[^']+)'[^{}]*?\bname:\s*'(\w+)'/g;
const LITERAL = /(['"`])(\.\.?\/[^'"`\s]*)\1/g;
const COMMENT = /\/\*[^]*?\*\/|\/\/.*/g;
const MARK =
  /(data-(?:tk|part)|dataset(?:\.(?:tk|part)|\['(?:tk|part)'\]))((?:['"]\]?)?)\s*(=(?!=)|:|,)\s*(\\?["'`]?)([\w-]*)(\$\{)?/g;
const CODE = /\.([cm]?[jt]sx?|vue|svelte)$/;
const ENDINGS = ['ts', 'tsx', 'mts', 'mjs', 'js', 'jsx', 'json', 'css', 'web.ts', 'web.tsx', 'web.js'];

function split(selector) {
  const parts = [''];
  let depth = 0;
  for (const char of selector) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === ',' && depth === 0) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts;
}

function groups(selector) {
  const inside = [];
  let depth = 0;
  let outside = '';
  for (const char of selector) {
    if (char === ')') depth--;
    if (depth > 0) inside.at(-1).text += char;
    else outside += char;
    if (char === '(' && depth++ === 0) inside.push({ text: '', negated: outside.endsWith(':not(') });
  }
  return { outside, inside: inside.filter(({ negated }) => !negated).map(({ text }) => text) };
}

function needs(selector) {
  const names = [];
  for (const part of split(selector)) {
    const { inside, outside } = groups(part);
    const [tk, box] = ['tk', 'part'].map((key) => new RegExp(`\\[data-${key}=["']?([\\w-]+)`).exec(outside)?.[1]);
    const nested = inside.map(needs).filter(Boolean);
    const found = tk
      ? [`tk=${tk}`]
      : (nested.find((all) => all.every((name) => name.startsWith('tk='))) ?? (box ? [`part=${box}`] : nested[0]));
    if (!found) return null;
    names.push(...found);
  }
  return names;
}

function isWhole(source) {
  const text = source.replace(/\/\*[^]*?\*\//g, '').replace(/(['"])(?:\\[^]|(?!\1)[^\\\n])*\1/g, '');
  const open = [];
  for (const char of text) {
    if ('({['.includes(char)) open.push(char);
    if (')}]'.includes(char) && open.pop() !== '({['[')}]'.indexOf(char)]) return false;
  }
  return !open.length && !/['"]|\/\*/.test(text) && /(^|[;}])\s*$/.test(text);
}

export function readSheet(source) {
  const text = source.replace(/\/\*[^]*?\*\//g, '').replace(/url\("[^"]*"\)/g, 'url()');
  const defines = [...text.matchAll(/@(?:keyframes|property)\s+([\w-]+)/g)].map((match) => match[1]);
  const names = new Set();
  const inside = [];
  let shared = false;
  let head = '';
  for (const char of text) {
    if (char === '{') {
      const rule = head.trim();
      const open = !inside.includes('rule');
      let kind = /^@(media|supports|layer|container|starting-style)/.test(rule) ? 'group' : 'rule';
      if (open && kind === 'rule' && !/^@(keyframes|property)/.test(rule)) {
        const found = needs(rule);
        if (found) found.forEach((name) => names.add(name));
        else kind = 'unnamed';
      }
      inside.push(kind);
    }
    if (';}'.includes(char) && head.trim() && inside.includes('unnamed') && !inside.includes('rule')) shared = true;
    if (char === '}') inside.pop();
    head = '{};'.includes(char) ? '' : head + char;
  }
  return { text, defines, names: shared || !isWhole(source) ? null : names };
}

function clause(text) {
  if (!text.startsWith('{')) return null;
  return text
    .replace(/[{}]/g, '')
    .split(',')
    .map((item) => item.trim().replace(/^type\s+/, ''))
    .filter(Boolean)
    .map((item) => item.split(/\s+as\s+/));
}

export function createGraph({ root, files, packages, before }) {
  const known = new Set(files);
  const nodes = new Map();

  const complete = (path) => {
    const bases = [path, path.replace(/\.[cm]?jsx?$/, '')];
    const all = bases.flatMap((base) => [
      base,
      ...ENDINGS.flatMap((end) => [`${base}.${end}`, `${base}/index.${end}`]),
    ]);
    return [...new Set(all)].filter((file) => known.has(file));
  };

  const sources = (dir) =>
    [dir, ...packages.get(dir).needs].flatMap((one) =>
      files.filter((file) => file.startsWith(`${one}/src/`) || file.startsWith(`${one}/css/`)),
    );

  const resolve = (from, request) => {
    const spec = request.replace(/[?#].*$/, '');
    if (spec.startsWith('.')) return complete(posix.join(posix.dirname(from), spec));
    for (const [dir, { name }] of packages) {
      if (spec !== name && !spec.startsWith(`${name}/`)) continue;
      const found = complete(`${dir}/src/${spec.slice(name.length + 1) || 'index'}`);
      return found.length ? found : sources(dir);
    }
    return [];
  };

  const matching = (from, template) => {
    const path = posix.join(posix.dirname(from), template.replace(/\$\{[^}]*\}/g, '\0'));
    const pattern = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('\0', '[^/]+');
    return files.filter((file) => new RegExp(`^${pattern}$`).test(file));
  };

  const readCode = (file, source) => {
    const edges = [];
    const globals = [];
    const exported = new Map();
    const stars = [];
    const near = [file];
    let rest = source.replace(FROM, (statement, type, what, _, spec) => {
      const targets = type ? [] : resolve(file, spec);
      const names = clause(what);
      if (statement.startsWith('export')) {
        if (names) for (const [name, as = name] of names) exported.set(as, { targets, names: [name] });
        else if (what === '*') stars.push(targets);
        else exported.set(what.split(/\s+/).at(-1), { targets, names: null });
      }
      if (type) return '';
      if (spec.startsWith('.')) near.push(...targets);
      edges.push({ targets, names: names?.map(([name]) => name) ?? null });
      return '';
    });
    const barrel =
      edges.length > 0 &&
      !rest
        .replace(COMMENT, '')
        .replace(/['"]use \w+['"];?/, '')
        .trim();
    rest = rest
      .replace(BARE, (_, quote, spec) => {
        edges.push({ targets: resolve(file, spec), names: null });
        return '';
      })
      .replace(ALIAS, '')
      .replace(GLOBAL, (_, spec, name) => {
        globals.push({ name, targets: resolve(file, spec) });
        return '';
      });
    for (const [, , path] of rest.matchAll(LITERAL)) {
      const bulk = path.includes('${');
      const targets = near.flatMap((from) => (bulk ? matching(from, path) : resolve(from, path)));
      edges.push({ targets, names: null, bulk, raw: true });
    }
    return { source, edges, globals, exported: barrel ? exported : null, stars };
  };

  const read = (file) => {
    if (nodes.has(file)) return nodes.get(file);
    let source = '';
    let gone = false;
    try {
      source = readFileSync(join(root, file), 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      gone = true;
    }
    let node = { source: '', edges: [], globals: [], exported: null, stars: [] };
    if (CODE.test(file)) node = readCode(file, source);
    if (CODE.test(file) && file.includes('/src/')) {
      const versions = [source, before.get(file) ?? source].map((text) => inspect(file, text));
      node.effects = gone || versions.some(({ effects }) => effects);
      node.erased = !gone && versions.every(({ erased }) => erased);
    }
    if (file.endsWith('.css')) {
      const sheets = [source, before.get(file) ?? ''].map(readSheet);
      const shared = gone || sheets.some(({ names }) => !names);
      node.sheet = {
        text: sheets.map(({ text }) => text).join('\n'),
        defines: sheets.flatMap(({ defines }) => defines),
        names: shared ? null : new Set(sheets.flatMap(({ names }) => [...names])),
      };
      for (const [, spec] of source.matchAll(/@import\s+(?:url\()?["']([^"']+)["']/g))
        node.edges.push({ targets: resolve(file, `./${spec}`), names: null, bulk: true });
    }
    nodes.set(file, node);
    return node;
  };

  const running = new Map();
  const runs = (file) => {
    if (!running.has(file)) {
      const all = new Set([file]);
      for (const one of all)
        for (const { targets, raw } of read(one).edges) if (!raw) targets.forEach((target) => all.add(target));
      running.set(
        file,
        [...all].filter((one) => one !== file && read(one).effects),
      );
    }
    return running.get(file);
  };

  const reach = (start) => {
    const seen = new Set();
    const done = new Set();
    const sheets = new Set();

    const follow = (targets, names, raw = false) => {
      for (const file of targets) {
        const node = read(file);
        if (node.erased && !raw) continue;
        seen.add(file);
        const wanted = names && node.exported ? names : [null];
        if (wanted === names && !done.has(file)) {
          done.add(file);
          follow(runs(file), null);
        }
        for (const name of wanted) {
          const key = `${file}\0${name ?? ''}`;
          if (done.has(key)) continue;
          done.add(key);
          const hit = name && node.exported.get(name);
          if (hit) follow(hit.targets, hit.names);
          else if (name && node.stars.length) node.stars.forEach((star) => follow(star, [name]));
          else expand(node);
        }
      }
    };

    const expand = (node) => {
      for (const { targets, names, bulk, raw } of node.edges) {
        const later = bulk ? targets.filter((file) => /\/css\/[^/]+\.css$/.test(file)) : [];
        later.forEach((file) => sheets.add(file));
        follow(
          targets.filter((file) => !later.includes(file)),
          names,
          raw,
        );
      }
    };

    const usedOf = (global) => {
      const used = new Set();
      const mention = new RegExp(`(?!(?<=['"])${global}['"])\\b${global}\\b(?:\\.(\\w+))?`, 'g');
      for (const file of [...seen].filter((one) => !one.includes('/src/')))
        for (const [, name] of read(file).source.matchAll(mention)) {
          if (!name) return null;
          used.add(name);
        }
      return [...used];
    };

    const markup = () => {
      const used = new Set();
      for (const file of seen)
        for (const [, key, close, sign, quote, name, dynamic] of read(file).source.matchAll(MARK)) {
          const attribute = key.startsWith('data-');
          if (!attribute && sign !== '=') continue;
          const kind = key.includes('part') ? 'part=' : 'tk=';
          const plain = attribute && !close && sign === '=';
          used.add(!name || dynamic || (!quote && !plain) ? kind : kind + name);
        }
      return used;
    };

    const applies = (file, used) => {
      const { names, defines } = read(file).sheet;
      if (!names || [...names].some((name) => used.has(name) || used.has(name.replace(/=.*/, '=')))) return true;
      return [...seen].some((other) => defines.some((name) => read(other).sheet?.text.includes(name)));
    };

    follow([start], null);
    for (let size = 0; size !== done.size;) {
      size = done.size;
      for (const file of [...seen]) for (const { name, targets } of read(file).globals) follow(targets, usedOf(name));
      const used = markup();
      for (const file of sheets) if (applies(file, used)) follow([file], null);
    }
    return seen;
  };

  return { reach, isErased: (file) => Boolean(read(file).erased) };
}
