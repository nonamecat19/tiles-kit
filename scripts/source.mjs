import { parseSync } from 'vite';

const TYPES = new Set(['TSInterfaceDeclaration', 'TSTypeAliasDeclaration', 'EmptyStatement']);
const EXPORTS = new Set(['ExportNamedDeclaration', 'ExportDefaultDeclaration']);
const ACTS = new Set([
  'AssignmentExpression',
  'AwaitExpression',
  'ImportExpression',
  'ThrowStatement',
  'UpdateExpression',
]);
const MAKERS = new Set(['InjectionToken', 'Map', 'RegExp', 'Set', 'WeakMap', 'WeakSet']);
const WRAPPERS = new Set(['InjectionToken', 'createContext', 'forwardRef', 'memo', 'webOnly']);
const DECORATORS = new Set(['Component', 'Directive', 'Injectable', 'Pipe']);
const PAGE = /\.(vue|svelte)$/;
const SCRIPT = /<script\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([^]*?)<\/script>/g;
const READERS = new Set([
  'Animated.createAnimatedComponent',
  'Array.from',
  'Object.entries',
  'Object.freeze',
  'Object.fromEntries',
  'Object.keys',
  'Object.values',
  'Number',
  'String',
  'Symbol',
  'String.raw',
  'StyleSheet.create',
]);
const LISTS = new Set(['filter', 'flatMap', 'join', 'map', 'padStart', 'slice', 'split', 'toString', 'toUpperCase']);

const isFunction = (node) => /Function/.test(node.type);
const isErased = (node) =>
  TYPES.has(node.type) || node.importKind === 'type' || node.exportKind === 'type' || node.declare === true;

function nameOf(callee) {
  if (callee.type === 'Identifier') return callee.name;
  if (callee.type !== 'MemberExpression' || callee.computed || callee.object.type !== 'Identifier') return '';
  return `${callee.object.name}.${callee.property.name}`;
}

function isKnown(node) {
  const callee = node.callee ?? node.tag;
  const name = nameOf(callee);
  if (node.type === 'NewExpression') return MAKERS.has(name);
  if (WRAPPERS.has(name) || READERS.has(name) || name.startsWith('Math.')) return true;
  return callee.type === 'MemberExpression' && !callee.computed && LISTS.has(callee.property.name);
}

function helpersOf(body) {
  const helpers = new Map();
  for (const node of body) {
    const own = EXPORTS.has(node.type) ? node.declaration : node;
    if (own?.type === 'FunctionDeclaration' && own.id) helpers.set(own.id.name, own);
    if (own?.type !== 'VariableDeclaration' || own.kind !== 'const') continue;
    for (const { id, init } of own.declarations) if (init && isFunction(init)) helpers.set(id.name, init);
  }
  return helpers;
}

function acts(node, helpers) {
  if (Array.isArray(node)) return node.some((one) => acts(one, helpers));
  if (!node || typeof node.type !== 'string') return false;
  if (isFunction(node) || isErased(node)) return false;
  if (node.type === 'Decorator') return !DECORATORS.has(nameOf(node.expression.callee ?? {}));
  if (node.type === 'PropertyDefinition' && !node.static)
    return acts(node.decorators, helpers) || (node.computed && acts(node.key, helpers));
  if (ACTS.has(node.type) || (node.type === 'UnaryExpression' && node.operator === 'delete')) return true;
  if (/^(Call|New|TaggedTemplate)Expression$/.test(node.type)) {
    const name = nameOf(node.callee ?? node.tag);
    if (name === 'defineComponent') return false;
    const helper = node.type === 'CallExpression' && helpers.get(name);
    if (!helper && !isKnown(node)) return true;
    if (helper) {
      const others = [...helpers].filter(([, one]) => one !== helper);
      const inner = helper.body.type === 'BlockStatement' ? helpersOf(helper.body.body) : [];
      const known = new Map([...others, ...inner]);
      if (acts(helper.params, known) || acts(helper.body, known)) return true;
    }
    const passed = WRAPPERS.has(name) ? [] : (node.arguments ?? []);
    const given = passed.map((one) => helpers.get(one.name) ?? one);
    if (given.some((one) => isFunction(one) && (acts(one.params, helpers) || acts(one.body, helpers)))) return true;
    if (/^(filter|flatMap|map)$/.test(node.callee?.property?.name) && given[0]?.type === 'Identifier')
      return !READERS.has(given[0].name) || acts(node.callee, helpers);
  }
  if (node.type === 'ImportDeclaration') return !node.specifiers.length;
  return Object.values(node).some((value) => typeof value === 'object' && acts(value, helpers));
}

function onLoad(file, text) {
  const isOnce = file.endsWith('.vue')
    ? (attributes) => !/\bsetup\b/.test(attributes)
    : (attributes) => /\bmodule\b/.test(attributes);
  return [...text.matchAll(SCRIPT)].flatMap(([, attributes, code]) => (isOnce(attributes) ? [code] : [])).join('\n');
}

export function inspect(file, text) {
  if (PAGE.test(file)) return { ...inspect(`${file}.ts`, onLoad(file, text)), erased: false };
  const { program, errors } = parseSync(file, text);
  if (errors.length) return { effects: true, erased: false };
  const { body } = program;
  const helpers = helpersOf(body);
  return {
    effects: body.some((node) => acts(EXPORTS.has(node.type) ? node.declaration : node, helpers)),
    erased: body.length > 0 && body.every(isErased),
  };
}
